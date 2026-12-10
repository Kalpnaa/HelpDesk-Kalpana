
using HelpDesk.Api.DTOs;

namespace HelpDesk.Api.Interfaces;

public interface IKnowledgeArticleService
{
    Task<KnowledgeArticleResponseDto?> GenerateAsync(
        int ticketId,
        int userId,
        string role,
        CancellationToken cancellationToken = default);

    Task<List<KnowledgeArticleResponseDto>> GetDraftsAsync(
        int userId,
        string role);

    Task<List<KnowledgeArticleResponseDto>> SearchApprovedAsync(
        string? query);

    Task<KnowledgeArticleResponseDto?> GetByIdAsync(
        int id,
        bool canReview);

    Task<KnowledgeArticleResponseDto?> UpdateAsync(
        int id,
        UpdateKnowledgeArticleDto dto);

    Task<KnowledgeArticleResponseDto?> ReviewAsync(
        int id,
        ReviewKnowledgeArticleDto dto,
        int reviewerId);
}
