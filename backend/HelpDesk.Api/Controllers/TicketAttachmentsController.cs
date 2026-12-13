
using System.Security.Claims;
using HelpDesk.Api.Constants;
using HelpDesk.Api.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HelpDesk.Api.Controllers;

[ApiController]
[Route("api/Tickets/{ticketId:int}/attachments")]
[Authorize]
public class TicketAttachmentsController : ControllerBase
{
    private readonly ITicketAttachmentService _attachmentService;
    private readonly ITicketService _ticketService;

    public TicketAttachmentsController(
        ITicketAttachmentService attachmentService,
        ITicketService ticketService)
    {
        _attachmentService = attachmentService;
        _ticketService = ticketService;
    }

    private int GetCurrentUserId()
    {
        var value = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(value, out var id) ? id : 0;
    }

    private async Task<bool> CanAccessTicketAsync(int ticketId)
    {
        var ticket = await _ticketService.GetTicketByIdAsync(ticketId);

        if (ticket == null)
            return false;

        var userId = GetCurrentUserId();
        var role = User.FindFirstValue(ClaimTypes.Role);

        return role switch
        {
            UserRoles.Customer => ticket.CreatedById == userId,
            UserRoles.Agent => ticket.AssignedToId == userId,
            UserRoles.Manager => true,
            UserRoles.Admin => true,
            _ => false
        };
    }

    [HttpGet]
    public async Task<IActionResult> GetAttachments(int ticketId)
    {
        if (!await CanAccessTicketAsync(ticketId))
            return Forbid();

        var attachments =
            await _attachmentService.GetAttachmentsAsync(ticketId);

        return Ok(attachments);
    }


    [HttpPost]
    [Authorize(Roles = UserRoles.Customer + "," +
                      UserRoles.Agent + "," +
                      UserRoles.Manager + "," +
                      UserRoles.Admin)]
    [RequestSizeLimit(55 * 1024 * 1024)]
    public async Task<IActionResult> UploadAttachments(
        int ticketId,
        [FromForm] List<IFormFile> files)
    {
        if (!await CanAccessTicketAsync(ticketId))
            return Forbid();

        var userId = GetCurrentUserId();

        if (userId == 0)
            return Unauthorized();

        try
        {
            var attachments =
                await _attachmentService.UploadAttachmentsAsync(
                    ticketId,
                    userId,
                    files);

            return Ok(attachments);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
        catch (KeyNotFoundException exception)
        {
            return NotFound(new { message = exception.Message });
        }
    }


    [HttpGet("{attachmentId:int}/download")]
    public async Task<IActionResult> DownloadAttachment(
        int ticketId,
        int attachmentId)
    {
        if (!await CanAccessTicketAsync(ticketId))
            return Forbid();

        var attachment =
            await _attachmentService.DownloadAttachmentAsync(
                attachmentId);

        if (attachment == null)
            return NotFound(new
            {
                message = "Attachment not found."
            });

        // Prevent downloading an attachment through another ticket's URL.
        var metadata =
            await _attachmentService.GetAttachmentsAsync(ticketId);

        if (!metadata.Any(a => a.Id == attachmentId))
        {
            await attachment.Value.FileStream.DisposeAsync();
            return NotFound();
        }

        return File(
            attachment.Value.FileStream,
            attachment.Value.ContentType,
            attachment.Value.FileName);
    }
}
