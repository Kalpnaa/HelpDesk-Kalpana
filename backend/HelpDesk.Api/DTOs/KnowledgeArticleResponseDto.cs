
using HelpDesk.Api.Enums;

namespace HelpDesk.Api.DTOs;

public class KnowledgeArticleResponseDto
{
    public int Id { get; set; }
    public int TicketId { get; set; }
    public string TicketNumber { get; set; } = string.Empty;

    public string Title { get; set; } = string.Empty;
    public string Problem { get; set; } = string.Empty;
    public string RootCause { get; set; } = string.Empty;
    public string Solution { get; set; } = string.Empty;
    public List<string> Steps { get; set; } = [];
    public string Category { get; set; } = string.Empty;

    public KnowledgeArticleStatus Status { get; set; }

    public int CreatedById { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public int? ReviewedById { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public string? ReviewComments { get; set; }
}
