
using HelpDesk.Api.Data;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Enums;
using HelpDesk.Api.Interfaces;
using HelpDesk.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HelpDesk.Api.Services;

public class TicketService : ITicketService
{
    private readonly ApplicationDbContext _context;
    private readonly TimeProvider _timeProvider;

    public TicketService(
        ApplicationDbContext context,
        TimeProvider timeProvider)
    {
        _context = context;
        _timeProvider = timeProvider;
    }

    // Always get the current instant from the injected clock.
    private DateTimeOffset GetCurrentUtcTime()
    {
        return _timeProvider.GetUtcNow();
    }

    // Convert existing UTC DateTime database values to DateTimeOffset.
    private static DateTimeOffset ToUtcOffset(DateTime value)
    {
        var utcValue = DateTime.SpecifyKind(value, DateTimeKind.Utc);
        return new DateTimeOffset(utcValue);
    }

    // 1. Customer creates a ticket
    public async Task<TicketResponseDto?> CreateTicketAsync(
        CreateTicketDto dto,
        int createdById)
    {
        var categoryExists = await _context.Categories.AnyAsync(
            c => c.Id == dto.CategoryId && c.IsActive);

        if (!categoryExists)
            return null;

        var now = GetCurrentUtcTime();

        var ticketNumber =
            $"HD-{now.UtcDateTime:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..8].ToUpper()}";

        var ticket = new Ticket
        {
            TicketNumber = ticketNumber,
            Title = dto.Title.Trim(),
            Description = dto.Description.Trim(),
            CategoryId = dto.CategoryId,
            Priority = dto.Priority,
            Status = TicketStatus.New,
            CreatedById = createdById,
            CreatedAt = now.UtcDateTime
        };

        _context.Tickets.Add(ticket);
        await _context.SaveChangesAsync();

        return await GetTicketByIdAsync(ticket.Id);
    }

    // 2. Customer views their own tickets
    public async Task<List<TicketResponseDto>> GetMyTicketsAsync(int userId)
    {
        var tickets = await _context.Tickets
            .AsNoTracking()
            .Include(t => t.Category)
            .Include(t => t.CreatedBy)
            .Include(t => t.AssignedTo)
            .Where(t => t.CreatedById == userId)
            .OrderByDescending(t => t.CreatedAt)
            .ToListAsync();

        var now = GetCurrentUtcTime();
        return tickets.Select(t => MapToDto(t, now)).ToList();
    }

    // 3. Agent views tickets assigned to them
    public async Task<List<TicketResponseDto>> GetAssignedTicketsAsync(
        int agentId)
    {
        var tickets = await _context.Tickets
            .AsNoTracking()
            .Include(t => t.Category)
            .Include(t => t.CreatedBy)
            .Include(t => t.AssignedTo)
            .Where(t => t.AssignedToId == agentId)
            .OrderByDescending(t => t.CreatedAt)
            .ToListAsync();

        var now = GetCurrentUtcTime();
        return tickets.Select(t => MapToDto(t, now)).ToList();
    }

    // 4. Manager/Admin views all tickets
    public async Task<List<TicketResponseDto>> GetAllTicketsAsync()
    {
        var tickets = await _context.Tickets
            .AsNoTracking()
            .Include(t => t.Category)
            .Include(t => t.CreatedBy)
            .Include(t => t.AssignedTo)
            .OrderByDescending(t => t.CreatedAt)
            .ToListAsync();

        var now = GetCurrentUtcTime();
        return tickets.Select(t => MapToDto(t, now)).ToList();
    }

    // 5. Get ticket details by ID
    public async Task<TicketResponseDto?> GetTicketByIdAsync(int id)
    {
        var ticket = await _context.Tickets
            .AsNoTracking()
            .Include(t => t.Category)
            .Include(t => t.CreatedBy)
            .Include(t => t.AssignedTo)
            .FirstOrDefaultAsync(t => t.Id == id);

        return ticket == null
            ? null
            : MapToDto(ticket, GetCurrentUtcTime());
    }

    // 6. Update ticket status
    public async Task<TicketResponseDto?> UpdateTicketStatusAsync(
        int id,
        UpdateTicketStatusDto dto)
    {
        var ticket = await _context.Tickets
            .Include(t => t.Category)
            .Include(t => t.CreatedBy)
            .Include(t => t.AssignedTo)
            .FirstOrDefaultAsync(t => t.Id == id);

        if (ticket == null)
            return null;

        var now = GetCurrentUtcTime();
        bool wasAlreadyResolved = ticket.Status == TicketStatus.Resolved;

        ticket.Status = dto.Status;
        ticket.UpdatedAt = now.UtcDateTime;

        if (dto.Status == TicketStatus.Resolved && !wasAlreadyResolved)
        {
            ticket.ResolvedAt = now.UtcDateTime;
        }
        else if (dto.Status != TicketStatus.Resolved)
        {
            ticket.ResolvedAt = null;
        }

        await _context.SaveChangesAsync();

        return MapToDto(ticket, now);
    }

    // 7. Manager/Admin assigns a ticket to an Agent
    public async Task<TicketResponseDto?> AssignTicketAsync(
        int id,
        AssignTicketDto dto)
    {
        var ticket = await _context.Tickets
            .Include(t => t.Category)
            .Include(t => t.CreatedBy)
            .Include(t => t.AssignedTo)
            .FirstOrDefaultAsync(t => t.Id == id);

        if (ticket == null)
            return null;

        var agent = await _context.Users.FirstOrDefaultAsync(
            u => u.Id == dto.AssignedToId && u.Role == "Agent");

        if (agent == null)
            return null;

        var now = GetCurrentUtcTime();

        ticket.AssignedToId = agent.Id;
        ticket.AssignedTo = agent;
        ticket.UpdatedAt = now.UtcDateTime;

        await _context.SaveChangesAsync();

        return MapToDto(ticket, now);
    }

    // Convert Ticket entity into TicketResponseDto
    private static TicketResponseDto MapToDto(
        Ticket ticket,
        DateTimeOffset now)
    {
        var createdAt = ToUtcOffset(ticket.CreatedAt);

        DateTimeOffset? resolvedAt = ticket.ResolvedAt.HasValue
            ? ToUtcOffset(ticket.ResolvedAt.Value)
            : null;

        // TimeSpan represents the elapsed duration.
        TimeSpan age = now - createdAt;

        TimeSpan? resolutionTime = resolvedAt.HasValue
            ? resolvedAt.Value - createdAt
            : null;

        var slaHours = ticket.Priority switch
        {
            TicketPriority.Low => 72,
            TicketPriority.Medium => 48,
            TicketPriority.High => 24,
            TicketPriority.Critical => 8,
            _ => 48
        };

        // DateTimeOffset keeps the offset explicit during calculations.
        DateTimeOffset deadlineAt = createdAt.AddHours(slaHours);

        bool isOverdue =
            ticket.Status != TicketStatus.Resolved &&
            ticket.Status != TicketStatus.Closed &&
            now > deadlineAt;

        TimeSpan remainingTime = deadlineAt - now;

        return new TicketResponseDto
        {
            Id = ticket.Id,
            TicketNumber = ticket.TicketNumber,
            Title = ticket.Title,
            Description = ticket.Description,
            CategoryId = ticket.CategoryId,
            CategoryName = ticket.Category.Name,
            Priority = ticket.Priority,
            Status = ticket.Status,
            CreatedById = ticket.CreatedById,
            CreatedByName = ticket.CreatedBy.FullName,
            AssignedToId = ticket.AssignedToId,
            AssignedToName = ticket.AssignedTo?.FullName,

            CreatedAt = DateTime.SpecifyKind(
                ticket.CreatedAt, DateTimeKind.Utc),

            UpdatedAt = ticket.UpdatedAt.HasValue
                ? DateTime.SpecifyKind(
                    ticket.UpdatedAt.Value, DateTimeKind.Utc)
                : null,

            ResolvedAt = ticket.ResolvedAt.HasValue
                ? DateTime.SpecifyKind(
                    ticket.ResolvedAt.Value, DateTimeKind.Utc)
                : null,

            AgeInHours = Math.Round(age.TotalHours, 2),

            ResolutionTimeInHours = resolutionTime.HasValue
                ? Math.Round(resolutionTime.Value.TotalHours, 2)
                : null,

            DeadlineAt = deadlineAt.UtcDateTime,
            IsOverdue = isOverdue,
            RemainingHours = Math.Round(
                remainingTime.TotalHours, 2)
        };
    }
}
