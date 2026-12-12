
using System.ComponentModel.DataAnnotations;

namespace HelpDesk.Api.DTOs;

public class SendTicketMessageDto
{
    [Required]
    [StringLength(2000, MinimumLength = 1)]
    public string Message { get; set; } = string.Empty;
}
