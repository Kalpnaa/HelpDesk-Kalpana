
using System.Security.Claims;
using HelpDesk.Api.Authorization;
using HelpDesk.Api.Constants;
using HelpDesk.Api.DTOs;
using Microsoft.AspNetCore.Authorization;
using Xunit;

namespace HelpDesk.Tests;

public class TicketAccessHandlerTests
{
    private static TicketResponseDto GetSampleTicket()
    {
        return new TicketResponseDto
        {
            Id = 1,
            TicketNumber = "HD-20261219-ABC12345",
            Title = "Internet not working",
            Description = "Unable to connect.",
            CreatedById = 1,
            AssignedToId = 2
        };
    }

    private static ClaimsPrincipal CreateUser(
        string role,
        string? userId = null)
    {
        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.Role, role)
        };

        if (userId != null)
        {
            claims.Add(
                new Claim(ClaimTypes.NameIdentifier, userId));
        }

        return new ClaimsPrincipal(
            new ClaimsIdentity(claims, "TestAuth"));
    }

    private static async Task<bool> AuthorizeTicketAsync(
        string role,
        string? userId,
        TicketResponseDto ticket)
    {
        var requirement = new TicketAccessRequirement();

        var context = new AuthorizationHandlerContext(
            new[] { requirement },
            CreateUser(role, userId),
            ticket);

        var handler = new TicketAccessHandler();

        await handler.HandleAsync(context);

        return context.HasSucceeded;
    }

    [Fact]
    public async Task Customer_CanAccessOwnTicket()
    {
        var allowed = await AuthorizeTicketAsync(
            UserRoles.Customer, "1", GetSampleTicket());

        Assert.True(allowed);
    }

    [Fact]
    public async Task Customer_CannotAccessAnotherCustomersTicket()
    {
        var allowed = await AuthorizeTicketAsync(
            UserRoles.Customer, "5", GetSampleTicket());

        Assert.False(allowed);
    }

    [Fact]
    public async Task Agent_CanAccessAssignedTicket()
    {
        var allowed = await AuthorizeTicketAsync(
            UserRoles.Agent, "2", GetSampleTicket());

        Assert.True(allowed);
    }

    [Fact]
    public async Task Agent_CannotAccessTicketAssignedToAnotherAgent()
    {
        var allowed = await AuthorizeTicketAsync(
            UserRoles.Agent, "5", GetSampleTicket());

        Assert.False(allowed);
    }

    [Fact]
    public async Task Manager_CanAccessAnyTicket()
    {
        var allowed = await AuthorizeTicketAsync(
            UserRoles.Manager, "10", GetSampleTicket());

        Assert.True(allowed);
    }

    [Fact]
    public async Task Admin_CanAccessAnyTicket()
    {
        var allowed = await AuthorizeTicketAsync(
            UserRoles.Admin, "20", GetSampleTicket());

        Assert.True(allowed);
    }

    [Fact]
    public async Task CustomerWithoutUserId_CannotAccessTicket()
    {
        var allowed = await AuthorizeTicketAsync(
            UserRoles.Customer, null, GetSampleTicket());

        Assert.False(allowed);
    }

    [Fact]
    public async Task AgentWithoutUserId_CannotAccessTicket()
    {
        var allowed = await AuthorizeTicketAsync(
            UserRoles.Agent, null, GetSampleTicket());

        Assert.False(allowed);
    }

    [Fact]
    public async Task UserWithInvalidUserId_CannotAccessTicket()
    {
        var allowed = await AuthorizeTicketAsync(
            UserRoles.Customer, "invalid-id", GetSampleTicket());

        Assert.False(allowed);
    }

    [Fact]
    public async Task UserWithUnknownRole_CannotAccessTicket()
    {
        var allowed = await AuthorizeTicketAsync(
            "UnknownRole", "1", GetSampleTicket());

        Assert.False(allowed);
    }
}
