
using System.ComponentModel.DataAnnotations;

namespace HelpDesk.Api.DTOs;

public class UpdateKnowledgeArticleDto
{
    [Required]
    [StringLength(150, MinimumLength = 5)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [StringLength(2000, MinimumLength = 10)]
    public string Problem { get; set; } = string.Empty;

    [Required]
    [StringLength(2000, MinimumLength = 10)]
    public string RootCause { get; set; } = string.Empty;

    [Required]
    [StringLength(2000, MinimumLength = 10)]
    public string Solution { get; set; } = string.Empty;

    [Required]
    [MinLength(1)]
    [MaxLength(15)]
    public List<string> Steps { get; set; } = [];

    [Required]
    [StringLength(100, MinimumLength = 2)]
    public string Category { get; set; } = string.Empty;
}
