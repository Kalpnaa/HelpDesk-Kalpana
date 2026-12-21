
using System.IO.Compression;
using HelpDesk.Api.Data;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Interfaces;
using HelpDesk.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HelpDesk.Api.Services;

public class TicketAttachmentService : ITicketAttachmentService
{
    private const long MaxFileSize = 10 * 1024 * 1024;
    private const long MaxTotalUploadSize = 50 * 1024 * 1024;
    private const int MaxFilesPerUpload = 5;
    private const int MaxFileNameLength = 255;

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
        Path.GetFullPath(Path.Combine(
            _environment.ContentRootPath,
            "App_Data",
            "TicketAttachments"));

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

        long totalSize = 0;

        foreach (var file in files)
        {
            if (file == null)
                throw new ArgumentException("Invalid file.");

            totalSize = checked(totalSize + file.Length);
        }

        if (totalSize > MaxTotalUploadSize)
            throw new ArgumentException(
                "The total upload size must not exceed 50 MB.");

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
                var safeOriginalFileName =
                    SanitizeOriginalFileName(file.FileName);

                var storedFileName =
                    $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}";

                var filePath = GetSafeStoragePath(storedFileName);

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
                    OriginalFileName = safeOriginalFileName,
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

        string filePath;

        try
        {
            filePath = GetSafeStoragePath(attachment.StoredFileName);
        }
        catch (ArgumentException)
        {
            return null;
        }

        if (!File.Exists(filePath))
            return null;

        var extension = Path.GetExtension(attachment.StoredFileName);

        if (!AllowedTypes.TryGetValue(extension, out var contentType))
            return null;

        var stream = new FileStream(
            filePath,
            FileMode.Open,
            FileAccess.Read,
            FileShare.Read);

        return (
            stream,
            contentType,
            attachment.OriginalFileName
        );
    }

    private static string SanitizeOriginalFileName(string fileName)
    {
        // Normalize both separator styles, regardless of host OS.
        var normalized = fileName.Replace('\\', '/');
        var safeName = Path.GetFileName(normalized);

        safeName = new string(safeName
            .Where(c => !char.IsControl(c))
            .ToArray())
            .Trim(' ', '.');

        if (string.IsNullOrWhiteSpace(safeName))
            throw new ArgumentException("Invalid file name.");

        if (safeName.Length > MaxFileNameLength)
            throw new ArgumentException(
                "The file name cannot exceed 255 characters.");

        return safeName;
    }

    private string GetSafeStoragePath(string storedFileName)
    {
        if (string.IsNullOrWhiteSpace(storedFileName) ||
            storedFileName != Path.GetFileName(storedFileName) ||
            storedFileName.Contains('/') ||
            storedFileName.Contains('\\'))
        {
            throw new ArgumentException("Invalid stored file name.");
        }

        var extension = Path.GetExtension(storedFileName);
        var nameWithoutExtension =
            Path.GetFileNameWithoutExtension(storedFileName);

        if (!AllowedTypes.ContainsKey(extension) ||
            !Guid.TryParseExact(nameWithoutExtension, "N", out _))
        {
            throw new ArgumentException("Invalid stored file name.");
        }

        var fullPath = Path.GetFullPath(
            Path.Combine(StorageDirectory, storedFileName));

        var rootWithSeparator =
            StorageDirectory.TrimEnd(
                Path.DirectorySeparatorChar,
                Path.AltDirectorySeparatorChar)
            + Path.DirectorySeparatorChar;

        var comparison = OperatingSystem.IsWindows()
            ? StringComparison.OrdinalIgnoreCase
            : StringComparison.Ordinal;

        if (!fullPath.StartsWith(rootWithSeparator, comparison))
            throw new ArgumentException("Invalid storage path.");

        return fullPath;
    }

    private static void ValidateFile(IFormFile file)
    {
        if (file.Length <= 0)
            throw new ArgumentException("Empty files are not allowed.");

        if (file.Length > MaxFileSize)
            throw new ArgumentException(
                "Each file must be smaller than or equal to 10 MB.");

        var extension = Path.GetExtension(file.FileName);

        if (string.IsNullOrWhiteSpace(extension) ||
            !AllowedTypes.ContainsKey(extension))
        {
            throw new ArgumentException(
                $"File type '{extension}' is not supported.");
        }

        using var stream = file.OpenReadStream();

        var valid = extension.ToLowerInvariant() switch
        {
            ".pdf" => ValidateSignature(
                stream,
                new byte[] { 0x25, 0x50, 0x44, 0x46, 0x2D }),

            ".png" => ValidateSignature(
                stream,
                new byte[] {
                    0x89, 0x50, 0x4E, 0x47,
                    0x0D, 0x0A, 0x1A, 0x0A
                }),

            ".jpg" or ".jpeg" => ValidateSignature(
                stream,
                new byte[] { 0xFF, 0xD8, 0xFF }),

            ".docx" => ValidateDocx(stream),

            ".txt" => ValidateTextFile(stream),

            _ => false
        };

        if (!valid)
            throw new ArgumentException(
                $"The contents of '{file.FileName}' do not match its extension.");
    }

    private static bool ValidateSignature(
        Stream stream,
        byte[] expected)
    {
        var actual = new byte[expected.Length];
        var bytesRead = stream.Read(actual, 0, actual.Length);

        return bytesRead == expected.Length &&
            actual.SequenceEqual(expected);
    }

    private static bool ValidateDocx(Stream stream)
    {
        try
        {
            using var archive = new ZipArchive(
                stream,
                ZipArchiveMode.Read,
                leaveOpen: true);

            var hasContentTypes = archive.Entries.Any(
                e => e.FullName.Equals(
                    "[Content_Types].xml",
                    StringComparison.OrdinalIgnoreCase));

            var hasWordDocument = archive.Entries.Any(
                e => e.FullName.Equals(
                    "word/document.xml",
                    StringComparison.OrdinalIgnoreCase));

            return hasContentTypes && hasWordDocument;
        }
        catch (InvalidDataException)
        {
            return false;
        }
        catch (IOException)
        {
            return false;
        }
    }

    private static bool ValidateTextFile(Stream stream)
    {
        var buffer = new byte[8192];
        int bytesRead;

        while ((bytesRead = stream.Read(
            buffer, 0, buffer.Length)) > 0)
        {
            for (var i = 0; i < bytesRead; i++)
            {
                var value = buffer[i];

                if (value == 0 ||
                    (value < 0x20 &&
                     value != 0x09 &&
                     value != 0x0A &&
                     value != 0x0D))
                {
                    return false;
                }
            }
        }

        return true;
    }
}
