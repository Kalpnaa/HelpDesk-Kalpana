using System.Security.Claims;
using HelpDesk.Api.Constants;
using HelpDesk.Api.DTOs;
using Microsoft.AspNetCore.Authorization;

namespace HelpDesk.Api.Authorization;

public sealed class TicketAccessHandler
    : AuthorizationHandler<TicketAccessRequirement, TicketResponseDto>
{
    protected override Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        TicketAccessRequirement requirement,
        TicketResponseDto ticket)
    {
        var role = context.User.FindFirstValue(ClaimTypes.Role);

        // Managers and Admins can access every ticket.
        if (role == UserRoles.Manager || role == UserRoles.Admin)
        {
            context.Succeed(requirement);
            return Task.CompletedTask;
        }

        // Customer and Agent access depends on their user ID.
        var userIdValue = context.User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!int.TryParse(userIdValue, out var userId))
        {
            return Task.CompletedTask;
        }

        if (role == UserRoles.Customer &&
            ticket.CreatedById == userId)
        {
            context.Succeed(requirement);
        }
        else if (role == UserRoles.Agent &&
                 ticket.AssignedToId == userId)
        {
            context.Succeed(requirement);
        }

        return Task.CompletedTask;
    }
}
