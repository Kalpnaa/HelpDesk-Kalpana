
using HelpDesk.Api.Data;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Enums;
using HelpDesk.Api.Models;
using HelpDesk.Api.Services;
using HelpDesk.Tests.Helpers;
using Xunit;

namespace HelpDesk.Tests;

public class TicketServiceTests
{
    // Helper: Create a test user
    private static async Task<User> AddUserAsync(
        ApplicationDbContext context,
        string name,
        string role)
    {
        var user = new User
        {
            FullName = name,
            Email = $"{Guid.NewGuid()}@test.com",
            PasswordHash = "test-hash",
            Role = role
        };

        context.Users.Add(user);
        await context.SaveChangesAsync();

        return user;
    }
    private sealed class ManualTimeProvider : TimeProvider
    {
        private DateTimeOffset _utcNow;

        public ManualTimeProvider(DateTimeOffset initialTime)
        {
            _utcNow = initialTime.ToUniversalTime();
        }

        public override DateTimeOffset GetUtcNow()
        {
            return _utcNow;
        }

        public void Advance(TimeSpan duration)
        {
            _utcNow = _utcNow.Add(duration);
        }
    }

    // Helper: Create a test category
    private static async Task<Category> AddCategoryAsync(
        ApplicationDbContext context,
        bool isActive = true)
    {
        var category = new Category
        {
            Name = $"Category-{Guid.NewGuid()}",
            Description = "Test category",
            IsActive = isActive
        };

        context.Categories.Add(category);
        await context.SaveChangesAsync();

        return category;
    }

    // Helper: Create a test ticket
    private static async Task<Ticket> AddTicketAsync(
        ApplicationDbContext context,
        Category category,
        User customer,
        User? agent = null)
    {
        var ticket = new Ticket
        {
            TicketNumber = $"HD-TEST-{Guid.NewGuid():N}",
            Title = "Test ticket",
            Description = "This is a test ticket description",
            CategoryId = category.Id,
            Category = category,
            Priority = TicketPriority.Medium,
            Status = TicketStatus.New,
            CreatedById = customer.Id,
            CreatedBy = customer,
            AssignedToId = agent?.Id,
            AssignedTo = agent
        };

        context.Tickets.Add(ticket);
        await context.SaveChangesAsync();

        return ticket;
    }

    // 1. Create ticket successfully
    [Fact]
    public async Task CreateTicketAsync_ShouldCreateTicket_WhenCategoryIsActive()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var category = await AddCategoryAsync(context);
        var customer = await AddUserAsync(context, "Test Customer", "Customer");

        var service = new TicketService(context, TimeProvider.System);

        var dto = new CreateTicketDto
        {
            Title = "Internet Problem",
            Description = "Internet connection is not working",
            CategoryId = category.Id,
            Priority = TicketPriority.High
        };

        // Act
        var result = await service.CreateTicketAsync(dto, customer.Id);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("Internet Problem", result.Title);
        Assert.Equal(TicketPriority.High, result.Priority);
        Assert.Equal(TicketStatus.New, result.Status);
        Assert.Equal(customer.Id, result.CreatedById);
        Assert.Equal(category.Id, result.CategoryId);
        Assert.StartsWith("HD-", result.TicketNumber);
        Assert.True(result.CreatedAt > DateTime.MinValue);
    }

    // 2. Reject ticket creation for an inactive category
    [Fact]
    public async Task CreateTicketAsync_ShouldReturnNull_WhenCategoryIsInactive()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var category = await AddCategoryAsync(context, false);
        var customer = await AddUserAsync(context, "Test Customer", "Customer");

        var service = new TicketService(context, TimeProvider.System);

        var dto = new CreateTicketDto
        {
            Title = "Internet Problem",
            Description = "Internet connection is not working",
            CategoryId = category.Id
        };

        // Act
        var result = await service.CreateTicketAsync(dto, customer.Id);

        // Assert
        Assert.Null(result);
        Assert.Empty(context.Tickets);
    }

    // 3. Customer sees only their own tickets
    [Fact]
    public async Task GetMyTicketsAsync_ShouldReturnOnlyCustomerTickets()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var category = await AddCategoryAsync(context);
        var customer1 = await AddUserAsync(context, "Customer One", "Customer");
        var customer2 = await AddUserAsync(context, "Customer Two", "Customer");

        await AddTicketAsync(context, category, customer1);
        await AddTicketAsync(context, category, customer2);

        var service = new TicketService(context, TimeProvider.System);

        // Act
        var result = await service.GetMyTicketsAsync(customer1.Id);

        // Assert
        Assert.Single(result);
        Assert.All(result, ticket =>
            Assert.Equal(customer1.Id, ticket.CreatedById));
    }

    // 4. Agent sees only assigned tickets
    [Fact]
    public async Task GetAssignedTicketsAsync_ShouldReturnOnlyAssignedTickets()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var category = await AddCategoryAsync(context);
        var customer = await AddUserAsync(context, "Customer", "Customer");
        var agent1 = await AddUserAsync(context, "Agent One", "Agent");
        var agent2 = await AddUserAsync(context, "Agent Two", "Agent");

        await AddTicketAsync(context, category, customer, agent1);
        await AddTicketAsync(context, category, customer, agent2);

        var service = new TicketService(context, TimeProvider.System);

        // Act
        var result = await service.GetAssignedTicketsAsync(agent1.Id);

        // Assert
        Assert.Single(result);
        Assert.Equal(agent1.Id, result[0].AssignedToId);
    }

    // 5. Manager/Admin can retrieve all tickets
    [Fact]
    public async Task GetAllTicketsAsync_ShouldReturnAllTickets()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var category = await AddCategoryAsync(context);
        var customer1 = await AddUserAsync(context, "Customer One", "Customer");
        var customer2 = await AddUserAsync(context, "Customer Two", "Customer");

        await AddTicketAsync(context, category, customer1);
        await AddTicketAsync(context, category, customer2);

        var service = new TicketService(context, TimeProvider.System);

        // Act
        var result = await service.GetAllTicketsAsync();

        // Assert
        Assert.Equal(2, result.Count);
    }

    // 6. Get existing ticket by ID
    [Fact]
    public async Task GetTicketByIdAsync_ShouldReturnTicket_WhenTicketExists()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var category = await AddCategoryAsync(context);
        var customer = await AddUserAsync(context, "Test Customer", "Customer");
        var ticket = await AddTicketAsync(context, category, customer);

        var service = new TicketService(context, TimeProvider.System);

        // Act
        var result = await service.GetTicketByIdAsync(ticket.Id);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(ticket.Id, result.Id);
        Assert.Equal(ticket.Title, result.Title);
        Assert.Equal(category.Name, result.CategoryName);
        Assert.Equal(customer.FullName, result.CreatedByName);
    }

    // 7. Return null for missing ticket
    [Fact]
    public async Task GetTicketByIdAsync_ShouldReturnNull_WhenTicketDoesNotExist()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();
        var service = new TicketService(context, TimeProvider.System);

        // Act
        var result = await service.GetTicketByIdAsync(999);

        // Assert
        Assert.Null(result);
    }

    // 8. Update ticket status successfully
    [Fact]
    public async Task UpdateTicketStatusAsync_ShouldUpdateStatus_WhenTicketExists()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var category = await AddCategoryAsync(context);
        var customer = await AddUserAsync(context, "Test Customer", "Customer");
        var ticket = await AddTicketAsync(context, category, customer);

        var service = new TicketService(context, TimeProvider.System);

        var dto = new UpdateTicketStatusDto
        {
            Status = TicketStatus.Resolved
        };

        // Act
        var result = await service.UpdateTicketStatusAsync(ticket.Id, dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(TicketStatus.Resolved, result.Status);
        Assert.NotNull(result.UpdatedAt);
    }

    // 9. Return null when updating missing ticket
    [Fact]
    public async Task UpdateTicketStatusAsync_ShouldReturnNull_WhenTicketDoesNotExist()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();
        var service = new TicketService(context, TimeProvider.System);

        var dto = new UpdateTicketStatusDto
        {
            Status = TicketStatus.Resolved
        };

        // Act
        var result = await service.UpdateTicketStatusAsync(999, dto);

        // Assert
        Assert.Null(result);
    }

    // 10. Assign ticket to a valid Agent
    [Fact]
    public async Task AssignTicketAsync_ShouldAssignTicket_WhenUserIsAgent()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var category = await AddCategoryAsync(context);
        var customer = await AddUserAsync(context, "Test Customer", "Customer");
        var agent = await AddUserAsync(context, "Test Agent", "Agent");
        var ticket = await AddTicketAsync(context, category, customer);

        var service = new TicketService(context, TimeProvider.System);

        var dto = new AssignTicketDto
        {
            AssignedToId = agent.Id
        };

        // Act
        var result = await service.AssignTicketAsync(ticket.Id, dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(agent.Id, result.AssignedToId);
        Assert.Equal(agent.FullName, result.AssignedToName);
        Assert.NotNull(result.UpdatedAt);
    }

    // 11. Reject assignment to a non-Agent user
    [Fact]
    public async Task AssignTicketAsync_ShouldReturnNull_WhenUserIsNotAgent()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var category = await AddCategoryAsync(context);
        var customer = await AddUserAsync(context, "Test Customer", "Customer");
        var anotherCustomer = await AddUserAsync(context, "Another Customer", "Customer");
        var ticket = await AddTicketAsync(context, category, customer);

        var service = new TicketService(context, TimeProvider.System);

        var dto = new AssignTicketDto
        {
            AssignedToId = anotherCustomer.Id
        };

        // Act
        var result = await service.AssignTicketAsync(ticket.Id, dto);

        // Assert
        Assert.Null(result);
        Assert.Null(ticket.AssignedToId);
    }

    // 12. Return null when assigning a missing ticket
    [Fact]
    public async Task AssignTicketAsync_ShouldReturnNull_WhenTicketDoesNotExist()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var agent = await AddUserAsync(context, "Test Agent", "Agent");
        var service = new TicketService(context, TimeProvider.System);

        var dto = new AssignTicketDto
        {
            AssignedToId = agent.Id
        };

        // Act
        var result = await service.AssignTicketAsync(999, dto);

        // Assert
        Assert.Null(result);
    }



[Fact]
public async Task GetTicketByIdAsync_ShouldCalculateAgeAndOverdueUsingInjectedTime()
{
    // Arrange
    using var context = TestDbContextFactory.Create();

    var category = await AddCategoryAsync(context);
    var customer = await AddUserAsync(
        context, "Test Customer", "Customer");

    var ticket = await AddTicketAsync(context, category, customer);

    var fixedNow = new DateTimeOffset(
        2026, 12, 13, 12, 0, 0, TimeSpan.Zero);

    ticket.CreatedAt = fixedNow.AddHours(-50).UtcDateTime;
    await context.SaveChangesAsync();

    var clock = new ManualTimeProvider(fixedNow);
    var service = new TicketService(context, clock);

    // Act
    var result = await service.GetTicketByIdAsync(ticket.Id);

    // Assert
    Assert.NotNull(result);
    Assert.Equal(50, result.AgeInHours);
    Assert.True(result.IsOverdue);
    Assert.Equal(-2, result.RemainingHours);
}

[Fact]
public async Task UpdateTicketStatusAsync_ShouldUseInjectedTimeForResolution()
{
    // Arrange
    using var context = TestDbContextFactory.Create();

    var category = await AddCategoryAsync(context);
    var customer = await AddUserAsync(
        context, "Test Customer", "Customer");

    var ticket = await AddTicketAsync(context, category, customer);

    var fixedNow = new DateTimeOffset(
        2026, 12, 13, 15, 30, 0, TimeSpan.Zero);

    var clock = new ManualTimeProvider(fixedNow);
    var service = new TicketService(context, clock);

    var dto = new UpdateTicketStatusDto
    {
        Status = TicketStatus.Resolved
    };

    // Act
    var result = await service.UpdateTicketStatusAsync(ticket.Id, dto);

    // Assert
    Assert.NotNull(result);
    Assert.Equal(TicketStatus.Resolved, result.Status);
    Assert.Equal(fixedNow.UtcDateTime, result.UpdatedAt);
    Assert.Equal(fixedNow.UtcDateTime, result.ResolvedAt);
}

[Fact]
public async Task GetTicketByIdAsync_ShouldUpdateAgeWhenClockAdvances()
{
    // Arrange
    using var context = TestDbContextFactory.Create();

    var category = await AddCategoryAsync(context);
    var customer = await AddUserAsync(
        context, "Test Customer", "Customer");

    var ticket = await AddTicketAsync(context, category, customer);

    var fixedNow = new DateTimeOffset(
        2026, 12, 13, 10, 0, 0, TimeSpan.Zero);

    ticket.CreatedAt = fixedNow.AddHours(-5).UtcDateTime;
    await context.SaveChangesAsync();

    var clock = new ManualTimeProvider(fixedNow);
    var service = new TicketService(context, clock);

    // Act
    var firstResult = await service.GetTicketByIdAsync(ticket.Id);

    clock.Advance(TimeSpan.FromHours(3));

    var secondResult = await service.GetTicketByIdAsync(ticket.Id);

    // Assert
    Assert.NotNull(firstResult);
    Assert.NotNull(secondResult);

    Assert.Equal(5, firstResult.AgeInHours);
    Assert.Equal(8, secondResult.AgeInHours);
}

}
