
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
public class TicketsController : ControllerBase
{
    private readonly ITicketService _ticketService;
    private readonly IAuthorizationService _authorizationService;

    public TicketsController(
        ITicketService ticketService,
        IAuthorizationService authorizationService)
    {
        _ticketService = ticketService;
        _authorizationService = authorizationService;
    }

   

    private int GetCurrentUserId()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(userId, out var id) ? id : 0;
    }

    [HttpPost]
    [Authorize(Policy = AuthorizationPolicies.CustomerOnly)]
    public async Task<IActionResult> CreateTicket(CreateTicketDto dto)
    {
        var userId = GetCurrentUserId();

        if (userId == 0)
            return Unauthorized();

        var ticket = await _ticketService.CreateTicketAsync(dto, userId);

        if (ticket == null)
        {
            return BadRequest(new
            {
                message = "Invalid or inactive category."
            });
        }

        return CreatedAtAction(
            nameof(GetTicketById),
            new { id = ticket.Id },
            ticket);
    }

    [HttpGet("my-tickets")]
    [Authorize(Policy = AuthorizationPolicies.CustomerOnly)]
    public async Task<IActionResult> GetMyTickets()
    {
        var userId = GetCurrentUserId();

        if (userId == 0)
            return Unauthorized();

        var tickets = await _ticketService.GetMyTicketsAsync(userId);

        return Ok(tickets);
    }

    [HttpGet("assigned")]
    [Authorize(Policy = AuthorizationPolicies.AgentOnly)]
    public async Task<IActionResult> GetAssignedTickets()
    {
        var agentId = GetCurrentUserId();

        if (agentId == 0)
            return Unauthorized();

        var tickets =
            await _ticketService.GetAssignedTicketsAsync(agentId);

        return Ok(tickets);
    }

    [HttpGet]
    [Authorize(Policy = AuthorizationPolicies.ManagerOrAdmin)]
    public async Task<IActionResult> GetAllTickets()
    {
        var tickets = await _ticketService.GetAllTicketsAsync();

        return Ok(tickets);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetTicketById(int id)
    {
        if (GetCurrentUserId() == 0)
            return Unauthorized();
        var ticket = await _ticketService.GetTicketByIdAsync(id);
        

        if (ticket == null)
            return NotFound(new { message = "Ticket not found." });

        var authorizationResult =
            await _authorizationService.AuthorizeAsync(
                User,
                ticket,
                AuthorizationPolicies.TicketAccess);

        if (!authorizationResult.Succeeded)
            return Forbid();

        return Ok(ticket);
    }

    [HttpPut("{id:int}/status")]
    [Authorize(Policy = AuthorizationPolicies.AgentOnly)]
    public async Task<IActionResult> UpdateTicketStatus(
        int id,
        UpdateTicketStatusDto dto)
    {
        if (GetCurrentUserId() == 0)
            return Unauthorized();
        var existingTicket =
            await _ticketService.GetTicketByIdAsync(id);
        
        

        if (existingTicket == null)
            return NotFound(new { message = "Ticket not found." });

        var authorizationResult =
            await _authorizationService.AuthorizeAsync(
                User,
                existingTicket,
                AuthorizationPolicies.TicketAccess);

        if (!authorizationResult.Succeeded)
            return Forbid();

        var updatedTicket =
            await _ticketService.UpdateTicketStatusAsync(id, dto);

        return Ok(updatedTicket);
    }

    [HttpPut("{id:int}/assign")]
    [Authorize(Policy = AuthorizationPolicies.ManagerOrAdmin)]
    public async Task<IActionResult> AssignTicket(
        int id,
        AssignTicketDto dto)
    {
        var ticket = await _ticketService.AssignTicketAsync(id, dto);

        if (ticket == null)
        {
            return BadRequest(new
            {
                message = "Ticket or Agent not found. Make sure the selected user has the Agent role."
            });
        }

        return Ok(ticket);
    }
}
