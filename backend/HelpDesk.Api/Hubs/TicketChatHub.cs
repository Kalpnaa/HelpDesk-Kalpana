
using System.Security.Claims;
using HelpDesk.Api.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace HelpDesk.Api.Hubs;

[Authorize]
public class TicketChatHub : Hub
{
    private readonly ITicketMessageService _messageService;

    public TicketChatHub(ITicketMessageService messageService)
    {
        _messageService = messageService;
    }

    public async Task JoinTicket(int ticketId)
    {
        var userId = GetCurrentUserId();

        if (userId == 0 ||
            !await _messageService.CanAccessTicketAsync(ticketId, userId))
        {
            throw new HubException("You are not allowed to access this conversation.");
        }

        await Groups.AddToGroupAsync(
            Context.ConnectionId,
            $"ticket-{ticketId}");
    }

    public async Task LeaveTicket(int ticketId)
    {
        await Groups.RemoveFromGroupAsync(
            Context.ConnectionId,
            $"ticket-{ticketId}");
    }

    public async Task SendMessage(int ticketId, string message)
    {
        var userId = GetCurrentUserId();

        if (userId == 0)
        {
            throw new HubException("Authentication required.");
        }

        var savedMessage = await _messageService.SendMessageAsync(
            ticketId, userId, message);

        if (savedMessage == null)
        {
            throw new HubException("You are not allowed to send messages in this conversation.");
        }

        // Broadcast only after the message has been saved successfully.
        await Clients.Group($"ticket-{ticketId}")
            .SendAsync("ReceiveMessage", savedMessage);
    }

    private int GetCurrentUserId()
    {
        var userId = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier);

        return int.TryParse(userId, out var id) ? id : 0;
    }
}
