
using HelpDesk.Api.Enums;

namespace HelpDesk.Api.Models;

public class KnowledgeArticle
{
    public int Id { get; set; }

    public int TicketId { get; set; }
    public Ticket Ticket { get; set; } = null!;

    public string Title { get; set; } = string.Empty;
    public string Problem { get; set; } = string.Empty;
    public string RootCause { get; set; } = string.Empty;
    public string Solution { get; set; } = string.Empty;

    // Stored as JSON in SQL Server.
    public string StepsJson { get; set; } = "[]";

    public string Category { get; set; } = string.Empty;

    public KnowledgeArticleStatus Status { get; set; }
        = KnowledgeArticleStatus.Draft;

    public int CreatedById { get; set; }
    public User CreatedBy { get; set; } = null!;

    public int? ReviewedById { get; set; }
    public User? ReviewedBy { get; set; }

    public string? ReviewComments { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public DateTime? ReviewedAt { get; set; }
}
