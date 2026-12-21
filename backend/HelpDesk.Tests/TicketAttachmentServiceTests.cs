using System.IO.Compression;
using HelpDesk.Api.Data;
using HelpDesk.Api.Enums;
using HelpDesk.Api.Models;
using HelpDesk.Api.Services;
using HelpDesk.Tests.Helpers;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Moq;
using Xunit;

namespace HelpDesk.Tests;

public class TicketAttachmentServiceTests
{
    private const int MaxFileSize = 10 * 1024 * 1024;

    private static FormFile CreateFile(
        string fileName,
        byte[] content)
    {
        var stream = new MemoryStream(content);

        return new FormFile(
            stream,
            0,
            stream.Length,
            "files",
            fileName)
        {
            Headers = new HeaderDictionary(),
            ContentType = "application/octet-stream"
        };
    }

    private static byte[] ValidPdf =>
        new byte[]
        {
            0x25, 0x50, 0x44, 0x46, 0x2D,
            0x31, 0x2E, 0x34
        };

    private sealed class TestFixture : IDisposable
    {
        private readonly string _rootPath;

        public ApplicationDbContext Context { get; }
        public TicketAttachmentService Service { get; }
        public User User { get; private set; } = null!;
        public Ticket Ticket { get; private set; } = null!;

        private TestFixture()
        {
            _rootPath = Path.Combine(
                Path.GetTempPath(),
                "HelpDeskAttachmentTests",
                Guid.NewGuid().ToString("N"));

            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(Guid.NewGuid().ToString())
                .Options;

            Context = new ApplicationDbContext(options);

            var environment = new Mock<IWebHostEnvironment>();
            environment.SetupGet(e => e.ContentRootPath)
                .Returns(_rootPath);

            Service = new TicketAttachmentService(
                Context,
                environment.Object,
                TimeProvider.System);
        }

        public static async Task<TestFixture> CreateAsync()
        {
            var fixture = new TestFixture();

            fixture.User = new User
            {
                FullName = "Test Customer",
                Email = $"customer-{Guid.NewGuid()}@test.com",
                PasswordHash = "test-hash",
                Role = "Customer"
            };

            var category = new Category
            {
                Name = $"Category-{Guid.NewGuid()}",
                Description = "Test category",
                IsActive = true
            };

            fixture.Context.Users.Add(fixture.User);
            fixture.Context.Categories.Add(category);

            await fixture.Context.SaveChangesAsync();

            fixture.Ticket = new Ticket
            {
                TicketNumber = $"HD-TEST-{Guid.NewGuid():N}",
                Title = "Attachment test ticket",
                Description = "Test ticket description",
                CategoryId = category.Id,
                Category = category,
                Priority = TicketPriority.Medium,
                Status = TicketStatus.New,
                CreatedById = fixture.User.Id,
                CreatedBy = fixture.User
            };

            fixture.Context.Tickets.Add(fixture.Ticket);
            await fixture.Context.SaveChangesAsync();

            return fixture;
        }

        public string StorageDirectory =>
            Path.Combine(
                _rootPath,
                "App_Data",
                "TicketAttachments");

        public void Dispose()
        {
            Context.Dispose();

            if (Directory.Exists(_rootPath))
            {
                Directory.Delete(_rootPath, recursive: true);
            }
        }
    }

    [Fact]
    public async Task UploadAttachmentsAsync_ValidPdf_UploadsAndDownloadsSuccessfully()
    {
        using var fixture = await TestFixture.CreateAsync();

        var file = CreateFile(
            @"C:\fakepath\report.pdf",
            ValidPdf);

        var result = await fixture.Service.UploadAttachmentsAsync(
            fixture.Ticket.Id,
            fixture.User.Id,
            new List<IFormFile> { file });

        var attachment = Assert.Single(result);

        Assert.Equal(fixture.Ticket.Id, attachment.TicketId);
        Assert.Equal("report.pdf", attachment.OriginalFileName);
        Assert.Equal("application/pdf", attachment.ContentType);
        Assert.Equal(ValidPdf.Length, attachment.FileSize);
        Assert.Equal(fixture.User.Id, attachment.UploadedById);
        Assert.Equal(fixture.User.FullName, attachment.UploadedByName);

        Assert.True(Directory.Exists(fixture.StorageDirectory));

        var storedFiles = Directory.GetFiles(fixture.StorageDirectory);
        var storedFile = Assert.Single(storedFiles);

        Assert.Equal(ValidPdf, await File.ReadAllBytesAsync(storedFile));

        var download = await fixture.Service.DownloadAttachmentAsync(
            attachment.Id);

        Assert.True(download.HasValue);

        using var downloadedStream = download.Value.FileStream;
        using var memoryStream = new MemoryStream();

        await downloadedStream.CopyToAsync(memoryStream);

        Assert.Equal(ValidPdf, memoryStream.ToArray());
        Assert.Equal("application/pdf", download.Value.ContentType);
        Assert.Equal("report.pdf", download.Value.FileName);
    }

    [Fact]
    public async Task UploadAttachmentsAsync_SpoofedPdfExtension_ThrowsArgumentException()
    {
        using var fixture = await TestFixture.CreateAsync();

        var file = CreateFile(
            "malicious.pdf",
            System.Text.Encoding.UTF8.GetBytes("This is not a PDF"));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            fixture.Service.UploadAttachmentsAsync(
                fixture.Ticket.Id,
                fixture.User.Id,
                new List<IFormFile> { file }));

        Assert.False(Directory.Exists(fixture.StorageDirectory));
        Assert.Empty(await fixture.Context.TicketAttachments.ToListAsync());
    }

    [Fact]
    public async Task UploadAttachmentsAsync_EmptyFile_ThrowsArgumentException()
    {
        using var fixture = await TestFixture.CreateAsync();

        var file = CreateFile("empty.pdf", Array.Empty<byte>());

        await Assert.ThrowsAsync<ArgumentException>(() =>
            fixture.Service.UploadAttachmentsAsync(
                fixture.Ticket.Id,
                fixture.User.Id,
                new List<IFormFile> { file }));
    }

    [Fact]
    public async Task UploadAttachmentsAsync_FileExceeding10Mb_ThrowsArgumentException()
    {
        using var fixture = await TestFixture.CreateAsync();

        var content = new byte[MaxFileSize + 1];
        var file = CreateFile("large.pdf", content);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            fixture.Service.UploadAttachmentsAsync(
                fixture.Ticket.Id,
                fixture.User.Id,
                new List<IFormFile> { file }));
    }

    [Fact]
    public async Task UploadAttachmentsAsync_MoreThanFiveFiles_ThrowsArgumentException()
    {
        using var fixture = await TestFixture.CreateAsync();

        var files = Enumerable.Range(1, 6)
            .Select(i => CreateFile($"file{i}.pdf", ValidPdf))
            .Cast<IFormFile>()
            .ToList();

        await Assert.ThrowsAsync<ArgumentException>(() =>
            fixture.Service.UploadAttachmentsAsync(
                fixture.Ticket.Id,
                fixture.User.Id,
                files));

        Assert.False(Directory.Exists(fixture.StorageDirectory));
    }

    [Fact]
    public async Task UploadAttachmentsAsync_InvalidDocxArchive_ThrowsArgumentException()
    {
        using var fixture = await TestFixture.CreateAsync();

        var file = CreateFile(
            "document.docx",
            System.Text.Encoding.UTF8.GetBytes("Not a DOCX archive"));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            fixture.Service.UploadAttachmentsAsync(
                fixture.Ticket.Id,
                fixture.User.Id,
                new List<IFormFile> { file }));
    }

    [Fact]
    public async Task UploadAttachmentsAsync_InvalidTextFile_ThrowsArgumentException()
    {
        using var fixture = await TestFixture.CreateAsync();

        var file = CreateFile(
            "invalid.txt",
            new byte[] { 0x48, 0x69, 0x01, 0x21 });

        await Assert.ThrowsAsync<ArgumentException>(() =>
            fixture.Service.UploadAttachmentsAsync(
                fixture.Ticket.Id,
                fixture.User.Id,
                new List<IFormFile> { file }));
    }

    [Fact]
    public async Task UploadAttachmentsAsync_ValidDocxArchive_UploadsSuccessfully()
    {
        using var fixture = await TestFixture.CreateAsync();

        using var docxStream = new MemoryStream();

        using (var archive = new ZipArchive(
            docxStream,
            ZipArchiveMode.Create,
            leaveOpen: true))
        {
            var contentTypes = archive.CreateEntry("[Content_Types].xml");

            using (var writer = new StreamWriter(contentTypes.Open()))
            {
                await writer.WriteAsync(
                    "<?xml version=\"1.0\"?><Types></Types>");
            }

            var document = archive.CreateEntry("word/document.xml");

            using (var writer = new StreamWriter(document.Open()))
            {
                await writer.WriteAsync(
                    "<?xml version=\"1.0\"?><document></document>");
            }
        }

        var file = CreateFile(
            "document.docx",
            docxStream.ToArray());

        var result = await fixture.Service.UploadAttachmentsAsync(
            fixture.Ticket.Id,
            fixture.User.Id,
            new List<IFormFile> { file });

        var attachment = Assert.Single(result);

        Assert.Equal("document.docx", attachment.OriginalFileName);
        Assert.Equal(
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            attachment.ContentType);
    }

    [Fact]
    public async Task UploadAttachmentsAsync_InvalidFileInBatch_DoesNotSaveAnyFile()
    {
        using var fixture = await TestFixture.CreateAsync();

        var validFile = CreateFile("valid.pdf", ValidPdf);

        var invalidFile = CreateFile(
            "invalid.pdf",
            System.Text.Encoding.UTF8.GetBytes("Not a PDF"));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            fixture.Service.UploadAttachmentsAsync(
                fixture.Ticket.Id,
                fixture.User.Id,
                new List<IFormFile> { validFile, invalidFile }));

        Assert.False(Directory.Exists(fixture.StorageDirectory));
        Assert.Empty(await fixture.Context.TicketAttachments.ToListAsync());
    }

    [Fact]
    public async Task UploadAttachmentsAsync_MissingTicket_ThrowsKeyNotFoundException()
    {
        using var fixture = await TestFixture.CreateAsync();

        var file = CreateFile("report.pdf", ValidPdf);

        await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            fixture.Service.UploadAttachmentsAsync(
                999999,
                fixture.User.Id,
                new List<IFormFile> { file }));
    }

    [Fact]
    public async Task UploadAttachmentsAsync_MissingUser_ThrowsKeyNotFoundException()
    {
        using var fixture = await TestFixture.CreateAsync();

        var file = CreateFile("report.pdf", ValidPdf);

        await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            fixture.Service.UploadAttachmentsAsync(
                fixture.Ticket.Id,
                999999,
                new List<IFormFile> { file }));
    }

    [Fact]
    public async Task DownloadAttachmentAsync_MissingAttachment_ReturnsNull()
    {
        using var fixture = await TestFixture.CreateAsync();

        var result = await fixture.Service.DownloadAttachmentAsync(999999);

        Assert.Null(result);
    }

    [Fact]
    public async Task DownloadAttachmentAsync_UnsafeStoredFileName_ReturnsNull()
    {
        using var fixture = await TestFixture.CreateAsync();

        var attachment = new TicketAttachment
        {
            TicketId = fixture.Ticket.Id,
            UploadedById = fixture.User.Id,
            OriginalFileName = "report.pdf",
            StoredFileName = "../outside.pdf",
            ContentType = "application/pdf",
            FileSize = 100,
            UploadedAt = DateTime.UtcNow
        };

        fixture.Context.TicketAttachments.Add(attachment);
        await fixture.Context.SaveChangesAsync();

        var result = await fixture.Service.DownloadAttachmentAsync(
            attachment.Id);

        Assert.Null(result);
    }

    [Fact]
    public async Task DownloadAttachmentAsync_MissingPhysicalFile_ReturnsNull()
    {
        using var fixture = await TestFixture.CreateAsync();

        var attachment = new TicketAttachment
        {
            TicketId = fixture.Ticket.Id,
            UploadedById = fixture.User.Id,
            OriginalFileName = "report.pdf",
            StoredFileName = $"{Guid.NewGuid():N}.pdf",
            ContentType = "application/pdf",
            FileSize = 100,
            UploadedAt = DateTime.UtcNow
        };

        fixture.Context.TicketAttachments.Add(attachment);
        await fixture.Context.SaveChangesAsync();

        var result = await fixture.Service.DownloadAttachmentAsync(
            attachment.Id);

        Assert.Null(result);
    }
}
