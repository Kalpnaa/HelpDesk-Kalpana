
using System.Security.Claims;
using HelpDesk.Api.Constants;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HelpDesk.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class KnowledgeArticlesController : ControllerBase
{
    private readonly IKnowledgeArticleService _service;

    public KnowledgeArticlesController(IKnowledgeArticleService service)
    {
        _service = service;
    }

    private int CurrentUserId =>
        int.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out var id) ? id : 0;

    private string CurrentRole =>
        User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;

    // POST: api/KnowledgeArticles/generate/5
    [HttpPost("generate/{ticketId:int}")]
    [Authorize(Roles = UserRoles.Agent + "," + UserRoles.Manager)]
    public async Task<IActionResult> Generate(
        int ticketId,
        CancellationToken cancellationToken)
    {
        if (CurrentUserId == 0)
        {
            return Unauthorized();
        }

        try
        {
            var article = await _service.GenerateAsync(
                ticketId,
                CurrentUserId,
                CurrentRole,
                cancellationToken);

            if (article == null)
            {
                return NotFound(new
                {
                    message = "Ticket not found."
                });
            }

            return Ok(article);
        }
        catch (UnauthorizedAccessException exception)
        {
            return Forbid();
        }
        catch (InvalidOperationException exception)
        {
            return BadRequest(new
            {
                message = exception.Message
            });
        }
    }

    // GET: api/KnowledgeArticles/drafts
    [HttpGet("drafts")]
    [Authorize(Roles = UserRoles.Agent + "," +
                      UserRoles.Manager + "," +
                      UserRoles.Admin)]
    public async Task<IActionResult> GetDrafts()
    {
        var articles = await _service.GetDraftsAsync(
            CurrentUserId,
            CurrentRole);

        return Ok(articles);
    }

    // GET: api/KnowledgeArticles/search?query=password
    [HttpGet("search")]
    public async Task<IActionResult> Search([FromQuery] string? query)
    {
        var articles = await _service.SearchApprovedAsync(query);

        return Ok(articles);
    }

    // GET: api/KnowledgeArticles/5
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var canReview =
            CurrentRole == UserRoles.Manager ||
            CurrentRole == UserRoles.Admin;

        var article = await _service.GetByIdAsync(id, canReview);

        if (article == null)
        {
            return NotFound(new
            {
                message = "Knowledge article not found."
            });
        }

        return Ok(article);
    }

    // PUT: api/KnowledgeArticles/5
    [HttpPut("{id:int}")]
    [Authorize(Roles = UserRoles.Manager + "," + UserRoles.Admin)]
    public async Task<IActionResult> Update(
        int id,
        UpdateKnowledgeArticleDto dto)
    {
        try
        {
            var article = await _service.UpdateAsync(id, dto);

            if (article == null)
            {
                return NotFound(new
                {
                    message = "Knowledge article not found."
                });
            }

            return Ok(article);
        }
        catch (InvalidOperationException exception)
        {
            return BadRequest(new
            {
                message = exception.Message
            });
        }
    }

    // PUT: api/KnowledgeArticles/5/review
    [HttpPut("{id:int}/review")]
    [Authorize(Roles = UserRoles.Manager + "," + UserRoles.Admin)]
    public async Task<IActionResult> Review(
        int id,
        ReviewKnowledgeArticleDto dto)
    {
        if (CurrentUserId == 0)
        {
            return Unauthorized();
        }

        try
        {
            var article = await _service.ReviewAsync(
                id,
                dto,
                CurrentUserId);

            if (article == null)
            {
                return NotFound(new
                {
                    message = "Knowledge article not found."
                });
            }

            return Ok(article);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new
            {
                message = exception.Message
            });
        }
        catch (InvalidOperationException exception)
        {
            return BadRequest(new
            {
                message = exception.Message
            });
        }
    }
}
