
using System.Security.Claims;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HelpDesk.Api.Controllers;

[ApiController]
[Route("api/tickets/{ticketId:int}/messages")]
[Authorize]
public class TicketMessagesController : ControllerBase
{
    private readonly ITicketMessageService _messageService;

    public TicketMessagesController(
        ITicketMessageService messageService)
    {
        _messageService = messageService;
    }

    private int GetCurrentUserId()
    {
        var userId = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        return int.TryParse(userId, out var id) ? id : 0;
    }

    // GET: api/tickets/5/messages
    [HttpGet]
    public async Task<IActionResult> GetMessages(int ticketId)
    {
        var userId = GetCurrentUserId();

        if (userId == 0)
            return Unauthorized();

        var messages = await _messageService.GetMessagesAsync(
            ticketId, userId);

        if (messages == null)
            return NotFound(new { message = "Ticket not found." });

        return Ok(messages);
    }

    // POST: api/tickets/5/messages
    [HttpPost]
    public async Task<IActionResult> SendMessage(
        int ticketId,
        SendTicketMessageDto dto)
    {
        var userId = GetCurrentUserId();

        if (userId == 0)
            return Unauthorized();

        var message = await _messageService.SendMessageAsync(
            ticketId, userId, dto.Message);

        if (message == null)
            return NotFound(new { message = "Ticket not found." });

        return Ok(message);
    }
}
