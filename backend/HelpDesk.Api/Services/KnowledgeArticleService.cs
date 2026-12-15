
using System.Text.Json;
using HelpDesk.Api.Constants;
using HelpDesk.Api.Data;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Enums;
using HelpDesk.Api.Interfaces;
using HelpDesk.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HelpDesk.Api.Services;

public class KnowledgeArticleService : IKnowledgeArticleService
{
    private readonly ApplicationDbContext _context;
    private readonly IOllamaService _ollamaService;
    private readonly ILogger<KnowledgeArticleService> _logger;

    public KnowledgeArticleService(
        ApplicationDbContext context,
        IOllamaService ollamaService,
        ILogger<KnowledgeArticleService> logger)
    {
        _context = context;
        _ollamaService = ollamaService;
        _logger = logger;
    }

    public async Task<KnowledgeArticleResponseDto?> GenerateAsync(
        int ticketId,
        int userId,
        string role,
        CancellationToken cancellationToken = default)
    {
        var ticket = await _context.Tickets
            .Include(t => t.Category)
            .FirstOrDefaultAsync(
                t => t.Id == ticketId,
                cancellationToken);

        if (ticket == null)
        {
            return null;
        }

        if (ticket.Status != TicketStatus.Resolved)
        {
            throw new InvalidOperationException(
                "Knowledge articles can only be generated from resolved tickets.");
        }

        if (role == UserRoles.Agent && ticket.AssignedToId != userId)
        {
            throw new UnauthorizedAccessException(
                "You can only generate articles from tickets assigned to you.");
        }

        var existing = await _context.KnowledgeArticles
            .FirstOrDefaultAsync(
                a => a.TicketId == ticketId,
                cancellationToken);

        if (existing?.Status == KnowledgeArticleStatus.Approved)
        {
            throw new InvalidOperationException(
                "An approved article already exists for this ticket.");
        }

        // Load the actual conversation in chronological order.
        // Include sender role, but never expose sender names or email addresses.
        var messages = await _context.TicketMessages
            .AsNoTracking()
            .Where(m => m.TicketId == ticketId)
            .OrderBy(m => m.SentAt)
            .Select(m => new
            {
                m.Message,
                SenderRole = m.Sender.Role
            })
            .ToListAsync(cancellationToken);

        if (messages.Count == 0)
        {
            throw new InvalidOperationException(
                "This ticket does not have a conversation yet. Add conversation messages before generating an article.");
        }

        var conversation = string.Join(
            Environment.NewLine,
            messages.Select(message =>
            {
                var speaker = message.SenderRole == UserRoles.Customer
                    ? "Customer"
                    : message.SenderRole == UserRoles.Agent
                        ? "Agent"
                        : "Support staff";

                return $"{speaker}: {message.Message}";
            }));

        var generated = await _ollamaService.GenerateArticleAsync(
            ticket.Title,
            ticket.Description,
            ticket.Category.Name,
            conversation,
            cancellationToken);

        if (generated == null)
        {
            throw new InvalidOperationException(
                "The AI could not generate a valid article. Please try again.");
        }

        if (existing == null)
        {
            existing = new KnowledgeArticle
            {
                TicketId = ticket.Id,
                CreatedById = userId,
                CreatedAt = DateTime.UtcNow
            };

            _context.KnowledgeArticles.Add(existing);
        }

        existing.Title = generated.Title;
        existing.Problem = generated.Problem;
        existing.RootCause = generated.RootCause;
        existing.Solution = generated.Solution;
        existing.StepsJson = JsonSerializer.Serialize(generated.Steps);
        existing.Category = generated.Category;
        existing.Status = KnowledgeArticleStatus.Draft;
        existing.ReviewComments = null;
        existing.ReviewedById = null;
        existing.ReviewedAt = null;
        existing.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Knowledge article {ArticleId} generated for ticket {TicketId} by user {UserId}.",
            existing.Id,
            ticketId,
            userId);

        return MapToDto(existing, ticket.TicketNumber);
    }

    public async Task<List<KnowledgeArticleResponseDto>> GetDraftsAsync(
        int userId,
        string role)
    {
        var query = _context.KnowledgeArticles
            .AsNoTracking()
            .Include(a => a.Ticket)
            .Where(a => a.Status != KnowledgeArticleStatus.Approved);

        if (role == UserRoles.Agent)
        {
            query = query.Where(a => a.CreatedById == userId);
        }

        var articles = await query
            .OrderByDescending(a => a.CreatedAt)
            .ToListAsync();

        return articles
            .Select(a => MapToDto(a, a.Ticket.TicketNumber))
            .ToList();
    }

    public async Task<List<KnowledgeArticleResponseDto>> SearchApprovedAsync(
        string? query)
    {
        var articlesQuery = _context.KnowledgeArticles
            .AsNoTracking()
            .Include(a => a.Ticket)
            .Where(a => a.Status == KnowledgeArticleStatus.Approved);

        if (!string.IsNullOrWhiteSpace(query))
        {
            var term = query.Trim();

            articlesQuery = articlesQuery.Where(a =>
                a.Title.Contains(term) ||
                a.Problem.Contains(term) ||
                a.Solution.Contains(term) ||
                a.Category.Contains(term));
        }

        var articles = await articlesQuery
            .OrderByDescending(a => a.ReviewedAt)
            .Take(100)
            .ToListAsync();

        return articles
            .Select(a => MapToDto(a, a.Ticket.TicketNumber))
            .ToList();
    }

    public async Task<KnowledgeArticleResponseDto?> GetByIdAsync(
        int id,
        bool canReview)
    {
        var article = await _context.KnowledgeArticles
            .AsNoTracking()
            .Include(a => a.Ticket)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (article == null)
        {
            return null;
        }

        if (!canReview &&
            article.Status != KnowledgeArticleStatus.Approved)
        {
            return null;
        }

        return MapToDto(article, article.Ticket.TicketNumber);
    }

    public async Task<KnowledgeArticleResponseDto?> UpdateAsync(
        int id,
        UpdateKnowledgeArticleDto dto)
    {
        var article = await _context.KnowledgeArticles
            .Include(a => a.Ticket)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (article == null)
        {
            return null;
        }

        if (article.Status == KnowledgeArticleStatus.Approved)
        {
            throw new InvalidOperationException(
                "Approved articles cannot be edited.");
        }

        article.Title = dto.Title.Trim();
        article.Problem = dto.Problem.Trim();
        article.RootCause = dto.RootCause.Trim();
        article.Solution = dto.Solution.Trim();
        article.StepsJson = JsonSerializer.Serialize(
            dto.Steps
                .Where(s => !string.IsNullOrWhiteSpace(s))
                .Select(s => s.Trim())
                .ToList());

        article.Category = dto.Category.Trim();
        article.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return MapToDto(article, article.Ticket.TicketNumber);
    }

    public async Task<KnowledgeArticleResponseDto?> ReviewAsync(
        int id,
        ReviewKnowledgeArticleDto dto,
        int reviewerId)
    {
        if (dto.Status != KnowledgeArticleStatus.Approved &&
            dto.Status != KnowledgeArticleStatus.Rejected)
        {
            throw new ArgumentException(
                "Review status must be Approved or Rejected.");
        }

        var article = await _context.KnowledgeArticles
            .Include(a => a.Ticket)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (article == null)
        {
            return null;
        }

        if (article.Status == KnowledgeArticleStatus.Approved)
        {
            throw new InvalidOperationException(
                "This article has already been approved.");
        }

        article.Status = dto.Status;
        article.ReviewComments = dto.ReviewComments?.Trim();
        article.ReviewedById = reviewerId;
        article.ReviewedAt = DateTime.UtcNow;
        article.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        _logger.LogInformation(
            "Knowledge article {ArticleId} reviewed with status {Status} by user {ReviewerId}.",
            id,
            dto.Status,
            reviewerId);

        return MapToDto(article, article.Ticket.TicketNumber);
    }

    private static KnowledgeArticleResponseDto MapToDto(
        KnowledgeArticle article,
        string ticketNumber)
    {
        List<string> steps;

        try
        {
            steps = JsonSerializer.Deserialize<List<string>>(
                article.StepsJson) ?? [];
        }
        catch (JsonException)
        {
            steps = [];
        }

        return new KnowledgeArticleResponseDto
        {
            Id = article.Id,
            TicketId = article.TicketId,
            TicketNumber = ticketNumber,
            Title = article.Title,
            Problem = article.Problem,
            RootCause = article.RootCause,
            Solution = article.Solution,
            Steps = steps,
            Category = article.Category,
            Status = article.Status,
            CreatedById = article.CreatedById,
            CreatedAt = article.CreatedAt,
            UpdatedAt = article.UpdatedAt,
            ReviewedById = article.ReviewedById,
            ReviewedAt = article.ReviewedAt,
            ReviewComments = article.ReviewComments
        };
    }
}
