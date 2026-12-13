
namespace HelpDesk.Api.Models;

public class TicketAttachment
{
    public int Id { get; set; }

    public int TicketId { get; set; }
    public Ticket Ticket { get; set; } = null!;

    public int UploadedById { get; set; }
    public User UploadedBy { get; set; } = null!;

    // Original filename shown to the user.
    public string OriginalFileName { get; set; } = string.Empty;

    // Random server-generated filename used on disk.
    public string StoredFileName { get; set; } = string.Empty;

    public string ContentType { get; set; } = string.Empty;

    public long FileSize { get; set; }

    public DateTime UploadedAt { get; set; }
}
