
using HelpDesk.Api.Data;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Interfaces;
using HelpDesk.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HelpDesk.Api.Services;

public class TicketMessageService : ITicketMessageService
{
    private readonly ApplicationDbContext _context;

    public TicketMessageService(ApplicationDbContext context)
    {
        _context = context;
    }

    // Check whether the user is the ticket's customer
    // or its currently assigned agent.
    public Task<bool> CanAccessTicketAsync(int ticketId, int userId)
{
    return _context.Tickets.AnyAsync(t =>
        t.Id == ticketId &&
        (t.CreatedById == userId || t.AssignedToId == userId));
}

    // Retrieve conversation history.
    public async Task<List<TicketMessageResponseDto>?> GetMessagesAsync(
        int ticketId,
        int userId)
    {
        if (!await CanAccessTicketAsync(ticketId, userId))
        {
            return null;
        }

        var messages = await _context.TicketMessages
            .AsNoTracking()
            .Include(m => m.Sender)
            .Where(m => m.TicketId == ticketId)
            .OrderBy(m => m.SentAt)
            .ToListAsync();

        return messages.Select(MapToDto).ToList();
    }

    // Save a message before returning it for broadcasting.
    public async Task<TicketMessageResponseDto?> SendMessageAsync(
        int ticketId,
        int userId,
        string message)
    {
        if (!await CanAccessTicketAsync(ticketId, userId))
        {
            return null;
        }

        if (string.IsNullOrWhiteSpace(message))
        {
            throw new ArgumentException("Message cannot be empty.");
        }

        var ticketMessage = new TicketMessage
        {
            TicketId = ticketId,
            SenderId = userId,
            Message = message.Trim(),
            SentAt = DateTime.UtcNow
        };

        _context.TicketMessages.Add(ticketMessage);

        await _context.SaveChangesAsync();

        var savedMessage = await _context.TicketMessages
            .AsNoTracking()
            .Include(m => m.Sender)
            .FirstAsync(m => m.Id == ticketMessage.Id);

        return MapToDto(savedMessage);
    }

    private static TicketMessageResponseDto MapToDto(
        TicketMessage message)
    {
        return new TicketMessageResponseDto
        {
            Id = message.Id,
            TicketId = message.TicketId,
            SenderId = message.SenderId,
            SenderName = message.Sender.FullName,
            Message = message.Message,
            SentAt = DateTime.SpecifyKind(
                message.SentAt,
                DateTimeKind.Utc)
        };
    }
}
