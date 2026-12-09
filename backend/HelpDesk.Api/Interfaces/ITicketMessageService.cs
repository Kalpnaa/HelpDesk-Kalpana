
using HelpDesk.Api.DTOs;

namespace HelpDesk.Api.Interfaces;

public interface ITicketMessageService
{
    Task<List<TicketMessageResponseDto>?> GetMessagesAsync(
        int ticketId,
        int userId);

    Task<TicketMessageResponseDto?> SendMessageAsync(
        int ticketId,
        int userId,
        string message);

        Task<bool> CanAccessTicketAsync(int ticketId, int userId);
}
