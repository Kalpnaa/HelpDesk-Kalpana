
using System.ComponentModel.DataAnnotations;
using HelpDesk.Api.Enums;

namespace HelpDesk.Api.DTOs;

public class ReviewKnowledgeArticleDto
{
    [Required]
    public KnowledgeArticleStatus Status { get; set; }

    [StringLength(500)]
    public string? ReviewComments { get; set; }
}
