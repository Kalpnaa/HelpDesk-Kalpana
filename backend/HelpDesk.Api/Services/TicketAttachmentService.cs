
using HelpDesk.Api.Data;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Interfaces;
using HelpDesk.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HelpDesk.Api.Services;

public class TicketAttachmentService : ITicketAttachmentService
{
    private const long MaxFileSize = 10 * 1024 * 1024;
    private const int MaxFilesPerUpload = 5;

    private readonly ApplicationDbContext _context;
    private readonly IWebHostEnvironment _environment;
    private readonly TimeProvider _timeProvider;

    private static readonly Dictionary<string, string> AllowedTypes =
        new(StringComparer.OrdinalIgnoreCase)
        {
            [".pdf"] = "application/pdf",
            [".png"] = "image/png",
            [".jpg"] = "image/jpeg",
            [".jpeg"] = "image/jpeg",
            [".txt"] = "text/plain",
            [".docx"] =
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        };

    public TicketAttachmentService(
        ApplicationDbContext context,
        IWebHostEnvironment environment,
        TimeProvider timeProvider)
    {
        _context = context;
        _environment = environment;
        _timeProvider = timeProvider;
    }

    private string StorageDirectory =>
        Path.Combine(
            _environment.ContentRootPath,
            "App_Data",
            "TicketAttachments");

    public async Task<List<TicketAttachmentResponseDto>>
        GetAttachmentsAsync(int ticketId)
    {
        return await _context.TicketAttachments
            .AsNoTracking()
            .Where(a => a.TicketId == ticketId)
            .OrderByDescending(a => a.UploadedAt)
            .Select(a => new TicketAttachmentResponseDto
            {
                Id = a.Id,
                TicketId = a.TicketId,
                OriginalFileName = a.OriginalFileName,
                ContentType = a.ContentType,
                FileSize = a.FileSize,
                UploadedAt = a.UploadedAt,
                UploadedById = a.UploadedById,
                UploadedByName = a.UploadedBy.FullName
            })
            .ToListAsync();
    }

    public async Task<List<TicketAttachmentResponseDto>>
        UploadAttachmentsAsync(
            int ticketId,
            int uploadedById,
            List<IFormFile> files)
    {
        if (files == null || files.Count == 0)
            throw new ArgumentException("Select at least one file.");

        if (files.Count > MaxFilesPerUpload)
            throw new ArgumentException(
                $"You can upload a maximum of {MaxFilesPerUpload} files at once.");

        var ticketExists = await _context.Tickets
            .AnyAsync(t => t.Id == ticketId);

        if (!ticketExists)
            throw new KeyNotFoundException("Ticket not found.");

        var userExists = await _context.Users
            .AnyAsync(u => u.Id == uploadedById);

        if (!userExists)
            throw new KeyNotFoundException("User not found.");

        // Validate every file before writing any file.
        foreach (var file in files)
        {
            ValidateFile(file);
        }

        Directory.CreateDirectory(StorageDirectory);

        var createdFiles = new List<string>();
        var attachments = new List<TicketAttachment>();

        try
        {
            foreach (var file in files)
            {
                var extension = Path.GetExtension(file.FileName);

                var storedFileName =
                    $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}";

                var filePath = Path.Combine(
                    StorageDirectory,
                    storedFileName);

                await using (var stream = new FileStream(
                    filePath,
                    FileMode.CreateNew,
                    FileAccess.Write,
                    FileShare.None,
                    81920,
                    useAsync: true))
                {
                    await file.CopyToAsync(stream);
                }

                createdFiles.Add(filePath);

                attachments.Add(new TicketAttachment
                {
                    TicketId = ticketId,
                    UploadedById = uploadedById,
                    OriginalFileName =
                        Path.GetFileName(file.FileName),
                    StoredFileName = storedFileName,
                    ContentType = AllowedTypes[extension],
                    FileSize = file.Length,
                    UploadedAt =
                        _timeProvider.GetUtcNow().UtcDateTime
                });
            }

            _context.TicketAttachments.AddRange(attachments);
            await _context.SaveChangesAsync();

            return await GetAttachmentsAsync(ticketId);
        }
        catch
        {
            // Remove files if database persistence fails.
            foreach (var path in createdFiles)
            {
                if (File.Exists(path))
                    File.Delete(path);
            }

            throw;
        }
    }

    public async Task<(
        Stream FileStream,
        string ContentType,
        string FileName)?>
        DownloadAttachmentAsync(int attachmentId)
    {
        var attachment = await _context.TicketAttachments
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == attachmentId);

        if (attachment == null)
            return null;

        var filePath = Path.Combine(
            StorageDirectory,
            attachment.StoredFileName);

        if (!File.Exists(filePath))
            return null;

        var stream = new FileStream(
            filePath,
            FileMode.Open,
            FileAccess.Read,
            FileShare.Read);

        return (
            stream,
            attachment.ContentType,
            attachment.OriginalFileName
        );
    }

    private static void ValidateFile(
        Microsoft.AspNetCore.Http.IFormFile file)
    {
        if (file == null || file.Length <= 0)
            throw new ArgumentException("Empty files are not allowed.");

        if (file.Length > MaxFileSize)
            throw new ArgumentException(
                "Each file must be smaller than or equal to 10 MB.");

        var extension = Path.GetExtension(file.FileName);

        if (string.IsNullOrWhiteSpace(extension) ||
            !AllowedTypes.TryGetValue(extension, out var expectedType))
        {
            throw new ArgumentException(
                $"File type '{extension}' is not supported.");
        }

        // The browser MIME type is not trusted.
        // Verify the actual file signature for supported binary formats.
        using var stream = file.OpenReadStream();

        var header = new byte[Math.Min(8, (int)file.Length)];

        var bytesRead = stream.Read(header, 0, header.Length);

        bool valid = extension.ToLowerInvariant() switch
        {
            ".pdf" => StartsWith(header, bytesRead,
                new byte[] { 0x25, 0x50, 0x44, 0x46, 0x2D }),

            ".png" => StartsWith(header, bytesRead,
                new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }),

            ".jpg" or ".jpeg" => StartsWith(header, bytesRead,
                new byte[] { 0xFF, 0xD8, 0xFF }),

            ".docx" => StartsWith(header, bytesRead,
                new byte[] { 0x50, 0x4B, 0x03, 0x04 }),

            ".txt" => IsTextFile(header, bytesRead),

            _ => false
        };

        if (!valid)
            throw new ArgumentException(
                $"The contents of '{file.FileName}' do not match its extension.");
    }

    private static bool StartsWith(
        byte[] actual,
        int actualLength,
        byte[] expected)
    {
        return actualLength >= expected.Length &&
            actual.Take(expected.Length).SequenceEqual(expected);
    }

    private static bool IsTextFile(byte[] bytes, int length)
    {
        if (length == 0)
            return false;

        // Reject binary control characters.
        return !bytes.Take(length).Any(b =>
            b == 0 ||
            (b < 0x20 && b != 0x09 && b != 0x0A && b != 0x0D));
    }
}
