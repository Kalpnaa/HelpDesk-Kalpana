
using HelpDesk.Api.DTOs;
using Microsoft.AspNetCore.Http;

namespace HelpDesk.Api.Interfaces;

public interface ITicketAttachmentService
{
    Task<List<TicketAttachmentResponseDto>> GetAttachmentsAsync(
        int ticketId);

    Task<List<TicketAttachmentResponseDto>> UploadAttachmentsAsync(
        int ticketId,
        int uploadedById,
        List<IFormFile> files);

    Task<(Stream FileStream, string ContentType, string FileName)?>
        DownloadAttachmentAsync(int attachmentId);
}
