
using System.Security.Claims;
using HelpDesk.Api.Constants;
using HelpDesk.Api.Controllers;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Enums;
using HelpDesk.Api.Interfaces;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Moq;
using Xunit;

namespace HelpDesk.Tests;

public class TicketsControllerTests
{
    // Reusable sample ticket
    private static TicketResponseDto GetSampleTicket()
    {
        return new TicketResponseDto
        {
            Id = 1,
            TicketNumber = "HD-20261201-ABC12345",
            Title = "Internet not working",
            Description = "Unable to connect to office Wi-Fi.",
            CategoryId = 1,
            CategoryName = "Technical Support",
            Priority = TicketPriority.High,
            Status = TicketStatus.New,
            CreatedById = 1,
            CreatedByName = "Test Customer",
            AssignedToId = 2,
            AssignedToName = "Test Agent",
            CreatedAt = DateTime.UtcNow
        };
    }

    // Creates a controller with simulated JWT claims
    private static TicketsController CreateController(
    Mock<ITicketService> mockService,
    string? userId,
    string role)
{
    var claims = new List<Claim>
    {
        new Claim(ClaimTypes.Role, role)
    };

    if (userId != null)
    {
        claims.Add(
            new Claim(ClaimTypes.NameIdentifier, userId)
        );
    }

    var identity = new ClaimsIdentity(claims, "TestAuth");
    var principal = new ClaimsPrincipal(identity);

    var mockAuthorizationService =
        new Mock<IAuthorizationService>();

    mockAuthorizationService
        .Setup(service => service.AuthorizeAsync(
            It.IsAny<ClaimsPrincipal>(),
            It.IsAny<object>(),
            It.IsAny<string>()))
        .Returns((
            ClaimsPrincipal user,
            object resource,
            string policy) =>
        {
            var ticket = (TicketResponseDto)resource;

            var currentRole = user.FindFirstValue(ClaimTypes.Role);
            var currentUserId = user.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(currentUserId, out var id))
                return Task.FromResult(AuthorizationResult.Failed());

            var allowed =
                currentRole == UserRoles.Manager ||
                currentRole == UserRoles.Admin ||
                (currentRole == UserRoles.Customer &&
                 ticket.CreatedById == id) ||
                (currentRole == UserRoles.Agent &&
                 ticket.AssignedToId == id);

            return Task.FromResult(
                allowed
                    ? AuthorizationResult.Success()
                    : AuthorizationResult.Failed()
            );
        });

    var controller = new TicketsController(
        mockService.Object,
        mockAuthorizationService.Object);

    controller.ControllerContext = new ControllerContext
    {
        HttpContext = new DefaultHttpContext
        {
            User = principal
        }
    };

    return controller;
}
    // 1. POST: Create ticket successfully
    [Fact]
    public async Task CreateTicket_ReturnsCreatedAtAction_WhenTicketIsCreated()
    {
        // Arrange
        var dto = new CreateTicketDto
        {
            Title = "Internet not working",
            Description = "Unable to connect to office Wi-Fi.",
            CategoryId = 1,
            Priority = TicketPriority.High
        };

        var ticket = GetSampleTicket();

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.CreateTicketAsync(dto, 1))
            .ReturnsAsync(ticket);

        var controller = CreateController(
            mockService, "1", UserRoles.Customer
        );

        // Act
        var result = await controller.CreateTicket(dto);

        // Assert
        var createdResult = Assert.IsType<CreatedAtActionResult>(result);

        Assert.Equal(
            nameof(TicketsController.GetTicketById),
            createdResult.ActionName
        );

        var returnedTicket =
            Assert.IsType<TicketResponseDto>(createdResult.Value);

        Assert.Equal(1, returnedTicket.Id);

        mockService.Verify(
            service => service.CreateTicketAsync(dto, 1),
            Times.Once
        );
    }

    // 2. POST: Invalid or inactive category
    [Fact]
    public async Task CreateTicket_ReturnsBadRequest_WhenCategoryIsInvalid()
    {
        // Arrange
        var dto = new CreateTicketDto
        {
            Title = "Internet not working",
            Description = "Unable to connect to office Wi-Fi.",
            CategoryId = 99
        };

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.CreateTicketAsync(dto, 1))
            .ReturnsAsync((TicketResponseDto?)null);

        var controller = CreateController(
            mockService, "1", UserRoles.Customer
        );

        // Act
        var result = await controller.CreateTicket(dto);

        // Assert
        Assert.IsType<BadRequestObjectResult>(result);

        mockService.Verify(
            service => service.CreateTicketAsync(dto, 1),
            Times.Once
        );
    }

    // 3. POST: Missing user ID
    [Fact]
    public async Task CreateTicket_ReturnsUnauthorized_WhenUserIdIsMissing()
    {
        // Arrange
        var dto = new CreateTicketDto
        {
            Title = "Internet not working",
            Description = "Unable to connect to office Wi-Fi.",
            CategoryId = 1
        };

        var mockService = new Mock<ITicketService>();

        var controller = CreateController(
            mockService, null, UserRoles.Customer
        );

        // Act
        var result = await controller.CreateTicket(dto);

        // Assert
        Assert.IsType<UnauthorizedResult>(result);

        mockService.Verify(
            service => service.CreateTicketAsync(
                It.IsAny<CreateTicketDto>(),
                It.IsAny<int>()
            ),
            Times.Never
        );
    }

    // 4. GET: My tickets successfully
    [Fact]
    public async Task GetMyTickets_ReturnsOkResult()
    {
        // Arrange
        var tickets = new List<TicketResponseDto>
        {
            GetSampleTicket()
        };

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.GetMyTicketsAsync(1))
            .ReturnsAsync(tickets);

        var controller = CreateController(
            mockService, "1", UserRoles.Customer
        );

        // Act
        var result = await controller.GetMyTickets();

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);

        var returnedTickets =
            Assert.IsType<List<TicketResponseDto>>(okResult.Value);

        Assert.Single(returnedTickets);

        mockService.Verify(
            service => service.GetMyTicketsAsync(1),
            Times.Once
        );
    }

    // 5. GET: My tickets without user ID
    [Fact]
    public async Task GetMyTickets_ReturnsUnauthorized_WhenUserIdIsMissing()
    {
        // Arrange
        var mockService = new Mock<ITicketService>();

        var controller = CreateController(
            mockService, null, UserRoles.Customer
        );

        // Act
        var result = await controller.GetMyTickets();

        // Assert
        Assert.IsType<UnauthorizedResult>(result);

        mockService.Verify(
            service => service.GetMyTicketsAsync(It.IsAny<int>()),
            Times.Never
        );
    }

    // 6. GET: Assigned tickets successfully
    [Fact]
    public async Task GetAssignedTickets_ReturnsOkResult()
    {
        // Arrange
        var tickets = new List<TicketResponseDto>
        {
            GetSampleTicket()
        };

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.GetAssignedTicketsAsync(2))
            .ReturnsAsync(tickets);

        var controller = CreateController(
            mockService, "2", UserRoles.Agent
        );

        // Act
        var result = await controller.GetAssignedTickets();

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);

        var returnedTickets =
            Assert.IsType<List<TicketResponseDto>>(okResult.Value);

        Assert.Single(returnedTickets);

        mockService.Verify(
            service => service.GetAssignedTicketsAsync(2),
            Times.Once
        );
    }

    // 7. GET: Assigned tickets without user ID
    [Fact]
    public async Task GetAssignedTickets_ReturnsUnauthorized_WhenUserIdIsMissing()
    {
        // Arrange
        var mockService = new Mock<ITicketService>();

        var controller = CreateController(
            mockService, null, UserRoles.Agent
        );

        // Act
        var result = await controller.GetAssignedTickets();

        // Assert
        Assert.IsType<UnauthorizedResult>(result);

        mockService.Verify(
            service => service.GetAssignedTicketsAsync(It.IsAny<int>()),
            Times.Never
        );
    }

    // 8. GET: All tickets
    [Fact]
    public async Task GetAllTickets_ReturnsOkResult()
    {
        // Arrange
        var tickets = new List<TicketResponseDto>
        {
            GetSampleTicket()
        };

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.GetAllTicketsAsync())
            .ReturnsAsync(tickets);

        var controller = CreateController(
            mockService, "3", UserRoles.Manager
        );

        // Act
        var result = await controller.GetAllTickets();

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);

        var returnedTickets =
            Assert.IsType<List<TicketResponseDto>>(okResult.Value);

        Assert.Single(returnedTickets);

        mockService.Verify(
            service => service.GetAllTicketsAsync(),
            Times.Once
        );
    }

    // 9. GET: Ticket by ID - Customer owns the ticket
    [Fact]
    public async Task GetTicketById_ReturnsOkResult_WhenCustomerOwnsTicket()
    {
        // Arrange
        var ticket = GetSampleTicket();

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.GetTicketByIdAsync(1))
            .ReturnsAsync(ticket);

        var controller = CreateController(
            mockService, "1", UserRoles.Customer
        );

        // Act
        var result = await controller.GetTicketById(1);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);

        var returnedTicket =
            Assert.IsType<TicketResponseDto>(okResult.Value);

        Assert.Equal(1, returnedTicket.Id);

        mockService.Verify(
            service => service.GetTicketByIdAsync(1),
            Times.Once
        );
    }

    // 10. GET: Ticket by ID - Ticket does not exist
    [Fact]
    public async Task GetTicketById_ReturnsNotFound_WhenTicketDoesNotExist()
    {
        // Arrange
        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.GetTicketByIdAsync(99))
            .ReturnsAsync((TicketResponseDto?)null);

        var controller = CreateController(
            mockService, "1", UserRoles.Customer
        );

        // Act
        var result = await controller.GetTicketById(99);

        // Assert
        Assert.IsType<NotFoundObjectResult>(result);

        mockService.Verify(
            service => service.GetTicketByIdAsync(99),
            Times.Once
        );
    }

    // 11. GET: Ticket by ID - Missing user ID
    [Fact]
    public async Task GetTicketById_ReturnsUnauthorized_WhenUserIdIsMissing()
    {
        // Arrange
        var ticket = GetSampleTicket();

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.GetTicketByIdAsync(1))
            .ReturnsAsync(ticket);

        var controller = CreateController(
            mockService, null, UserRoles.Customer
        );

        // Act
        var result = await controller.GetTicketById(1);

        // Assert
        Assert.IsType<UnauthorizedResult>(result);
    }

    // 12. GET: Customer cannot access another customer's ticket
    [Fact]
    public async Task GetTicketById_ReturnsForbid_WhenCustomerDoesNotOwnTicket()
    {
        // Arrange
        var ticket = GetSampleTicket();

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.GetTicketByIdAsync(1))
            .ReturnsAsync(ticket);

        var controller = CreateController(
            mockService, "5", UserRoles.Customer
        );

        // Act
        var result = await controller.GetTicketById(1);

        // Assert
        Assert.IsType<ForbidResult>(result);
    }

    // 13. GET: Agent cannot access an unassigned ticket
    [Fact]
    public async Task GetTicketById_ReturnsForbid_WhenTicketIsNotAssignedToAgent()
    {
        // Arrange
        var ticket = GetSampleTicket();

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.GetTicketByIdAsync(1))
            .ReturnsAsync(ticket);

        var controller = CreateController(
            mockService, "5", UserRoles.Agent
        );

        // Act
        var result = await controller.GetTicketById(1);

        // Assert
        Assert.IsType<ForbidResult>(result);
    }

    // 14. GET: Manager can access ticket
    [Fact]
    public async Task GetTicketById_ReturnsOkResult_WhenManagerAccessesTicket()
    {
        // Arrange
        var ticket = GetSampleTicket();

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.GetTicketByIdAsync(1))
            .ReturnsAsync(ticket);

        var controller = CreateController(
            mockService, "3", UserRoles.Manager
        );

        // Act
        var result = await controller.GetTicketById(1);

        // Assert
        Assert.IsType<OkObjectResult>(result);
    }

    // 15. PUT: Update ticket status successfully
    [Fact]
    public async Task UpdateTicketStatus_ReturnsOkResult_WhenAgentOwnsAssignment()
    {
        // Arrange
        var ticket = GetSampleTicket();

        var dto = new UpdateTicketStatusDto
        {
            Status = TicketStatus.Resolved
        };

        var updatedTicket = GetSampleTicket();
        updatedTicket.Status = TicketStatus.Resolved;

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.GetTicketByIdAsync(1))
            .ReturnsAsync(ticket);

        mockService
            .Setup(service => service.UpdateTicketStatusAsync(1, dto))
            .ReturnsAsync(updatedTicket);

        var controller = CreateController(
            mockService, "2", UserRoles.Agent
        );

        // Act
        var result = await controller.UpdateTicketStatus(1, dto);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);

        var returnedTicket =
            Assert.IsType<TicketResponseDto>(okResult.Value);

        Assert.Equal(TicketStatus.Resolved, returnedTicket.Status);

        mockService.Verify(
            service => service.UpdateTicketStatusAsync(1, dto),
            Times.Once
        );
    }

    // 16. PUT: Update status - Ticket does not exist
    [Fact]
    public async Task UpdateTicketStatus_ReturnsNotFound_WhenTicketDoesNotExist()
    {
        // Arrange
        var dto = new UpdateTicketStatusDto
        {
            Status = TicketStatus.Resolved
        };

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.GetTicketByIdAsync(99))
            .ReturnsAsync((TicketResponseDto?)null);

        var controller = CreateController(
            mockService, "2", UserRoles.Agent
        );

        // Act
        var result = await controller.UpdateTicketStatus(99, dto);

        // Assert
        Assert.IsType<NotFoundObjectResult>(result);

        mockService.Verify(
            service => service.UpdateTicketStatusAsync(
                It.IsAny<int>(),
                It.IsAny<UpdateTicketStatusDto>()
            ),
            Times.Never
        );
    }

    // 17. PUT: Update status - Ticket assigned to another agent
    [Fact]
    public async Task UpdateTicketStatus_ReturnsForbid_WhenTicketIsAssignedToAnotherAgent()
    {
        // Arrange
        var ticket = GetSampleTicket();

        var dto = new UpdateTicketStatusDto
        {
            Status = TicketStatus.Resolved
        };

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.GetTicketByIdAsync(1))
            .ReturnsAsync(ticket);

        var controller = CreateController(
            mockService, "5", UserRoles.Agent
        );

        // Act
        var result = await controller.UpdateTicketStatus(1, dto);

        // Assert
        Assert.IsType<ForbidResult>(result);

        mockService.Verify(
            service => service.UpdateTicketStatusAsync(
                It.IsAny<int>(),
                It.IsAny<UpdateTicketStatusDto>()
            ),
            Times.Never
        );
    }

    // 18. PUT: Update status - Missing user ID
    [Fact]
    public async Task UpdateTicketStatus_ReturnsUnauthorized_WhenUserIdIsMissing()
    {
        // Arrange
        var dto = new UpdateTicketStatusDto
        {
            Status = TicketStatus.Resolved
        };

        var mockService = new Mock<ITicketService>();

        var controller = CreateController(
            mockService, null, UserRoles.Agent
        );

        // Act
        var result = await controller.UpdateTicketStatus(1, dto);

        // Assert
        Assert.IsType<UnauthorizedResult>(result);

        mockService.Verify(
            service => service.GetTicketByIdAsync(It.IsAny<int>()),
            Times.Never
        );
    }

    // 19. PUT: Assign ticket successfully
    [Fact]
    public async Task AssignTicket_ReturnsOkResult_WhenTicketIsAssigned()
    {
        // Arrange
        var dto = new AssignTicketDto
        {
            AssignedToId = 2
        };

        var ticket = GetSampleTicket();

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.AssignTicketAsync(1, dto))
            .ReturnsAsync(ticket);

        var controller = CreateController(
            mockService, "3", UserRoles.Manager
        );

        // Act
        var result = await controller.AssignTicket(1, dto);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);

        var returnedTicket =
            Assert.IsType<TicketResponseDto>(okResult.Value);

        Assert.Equal(2, returnedTicket.AssignedToId);

        mockService.Verify(
            service => service.AssignTicketAsync(1, dto),
            Times.Once
        );
    }

    // 20. PUT: Assign ticket - Ticket or Agent invalid
    [Fact]
    public async Task AssignTicket_ReturnsBadRequest_WhenTicketOrAgentIsInvalid()
    {
        // Arrange
        var dto = new AssignTicketDto
        {
            AssignedToId = 99
        };

        var mockService = new Mock<ITicketService>();

        mockService
            .Setup(service => service.AssignTicketAsync(1, dto))
            .ReturnsAsync((TicketResponseDto?)null);

        var controller = CreateController(
            mockService, "3", UserRoles.Manager
        );

        // Act
        var result = await controller.AssignTicket(1, dto);

        // Assert
        Assert.IsType<BadRequestObjectResult>(result);

        mockService.Verify(
            service => service.AssignTicketAsync(1, dto),
            Times.Once
        );
    }
}
