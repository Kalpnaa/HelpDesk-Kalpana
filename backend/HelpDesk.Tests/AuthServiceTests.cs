
using HelpDesk.Api.Data;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Models;
using HelpDesk.Api.Services;
using HelpDesk.Tests.Helpers;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Moq;
using Microsoft.EntityFrameworkCore;

namespace HelpDesk.Tests;

public class AuthServiceTests
{
    private static JwtService CreateJwtService()
    {
        var settings = new Dictionary<string, string?>
        {
            ["Jwt:Key"] = "ThisIsATestSecretKeyWithAtLeast32Chars!",
            ["Jwt:Issuer"] = "HelpDesk.Tests",
            ["Jwt:Audience"] = "HelpDesk.Tests.Client",
            ["Jwt:ExpiryInMinutes"] = "30"
        };

        IConfiguration configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(settings)
            .Build();

        return new JwtService(configuration);
    }

    private static User CreateTestUser()
    {
        return new User
        {
            Id = 1,
            FullName = "Test Customer",
            Email = "customer@test.com",
            PasswordHash = "existing-password-hash",
            Role = "Customer"
        };
    }

    [Fact]
    public async Task LoginAsync_ShouldReturnToken_WhenCredentialsAreValid()
    {
        using var context = TestDbContextFactory.Create();

        var user = CreateTestUser();
        context.Users.Add(user);
        await context.SaveChangesAsync();

        var hasher = new Mock<IPasswordHasher<User>>();

        hasher.Setup(h => h.VerifyHashedPassword(
                It.IsAny<User>(),
                "existing-password-hash",
                "CorrectPassword123"))
            .Returns(PasswordVerificationResult.Success);

        var service = new AuthService(
            context,
            hasher.Object,
            CreateJwtService());

        var result = await service.LoginAsync(new LoginDto
        {
            Email = " CUSTOMER@TEST.COM ",
            Password = "CorrectPassword123"
        });

        Assert.NotNull(result);
        Assert.Equal(user.Email, result.Email);
        Assert.False(string.IsNullOrWhiteSpace(result.Token));

        hasher.Verify(h => h.HashPassword(
            It.IsAny<User>(),
            It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task LoginAsync_ShouldReturnNull_WhenPasswordIsIncorrect()
    {
        using var context = TestDbContextFactory.Create();

        var user = CreateTestUser();
        context.Users.Add(user);
        await context.SaveChangesAsync();

        var hasher = new Mock<IPasswordHasher<User>>();

        hasher.Setup(h => h.VerifyHashedPassword(
                It.IsAny<User>(),
                It.IsAny<string>(),
                "WrongPassword"))
            .Returns(PasswordVerificationResult.Failed);

        var service = new AuthService(
            context,
            hasher.Object,
            CreateJwtService());

        var result = await service.LoginAsync(new LoginDto
        {
            Email = user.Email,
            Password = "WrongPassword"
        });

        Assert.Null(result);

        hasher.Verify(h => h.HashPassword(
            It.IsAny<User>(),
            It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task LoginAsync_ShouldRehashPassword_WhenRehashIsNeeded()
    {
        using var context = TestDbContextFactory.Create();

        var user = CreateTestUser();
        context.Users.Add(user);
        await context.SaveChangesAsync();

        var hasher = new Mock<IPasswordHasher<User>>();

        hasher.Setup(h => h.VerifyHashedPassword(
                It.IsAny<User>(),
                "existing-password-hash",
                "CorrectPassword123"))
            .Returns(PasswordVerificationResult.SuccessRehashNeeded);

        hasher.Setup(h => h.HashPassword(
                It.IsAny<User>(),
                "CorrectPassword123"))
            .Returns("upgraded-password-hash");

        var service = new AuthService(
            context,
            hasher.Object,
            CreateJwtService());

        var result = await service.LoginAsync(new LoginDto
        {
            Email = user.Email,
            Password = "CorrectPassword123"
        });

        Assert.NotNull(result);
        Assert.Equal("upgraded-password-hash", user.PasswordHash);

        var savedUser = await context.Users.FindAsync(user.Id);
        Assert.Equal("upgraded-password-hash", savedUser!.PasswordHash);

        hasher.Verify(h => h.HashPassword(
            user,
            "CorrectPassword123"), Times.Once);
    }

    [Fact]
    public async Task LoginAsync_ShouldReturnNull_WhenUserDoesNotExist()
    {
        using var context = TestDbContextFactory.Create();

        var hasher = new Mock<IPasswordHasher<User>>();

        var service = new AuthService(
            context,
            hasher.Object,
            CreateJwtService());

        var result = await service.LoginAsync(new LoginDto
        {
            Email = "missing@test.com",
            Password = "SomePassword123"
        });

        Assert.Null(result);

        hasher.Verify(h => h.VerifyHashedPassword(
            It.IsAny<User>(),
            It.IsAny<string>(),
            It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task RegisterAsync_ShouldCreateCustomer_WhenRegistrationIsValid()
    {
        using var context = TestDbContextFactory.Create();

        var hasher = new Mock<IPasswordHasher<User>>();
        hasher.Setup(h => h.HashPassword(
                It.IsAny<User>(),
                "SecurePassword123"))
            .Returns("hashed-password");

        var service = new AuthService(
            context,
            hasher.Object,
            CreateJwtService());

        var result = await service.RegisterAsync(new RegisterDto
        {
            FullName = "  Test Customer  ",
            Email = " CUSTOMER@TEST.COM ",
            Password = "SecurePassword123"
        });

        Assert.NotNull(result);
        Assert.Equal("Test Customer", result.FullName);
        Assert.Equal("customer@test.com", result.Email);
        Assert.Equal("Customer", result.Role);

        var savedUser = await context.Users.SingleAsync();

        Assert.Equal("hashed-password", savedUser.PasswordHash);
        Assert.NotEqual("SecurePassword123", savedUser.PasswordHash);
        Assert.Equal("Customer", savedUser.Role);

        hasher.Verify(h => h.HashPassword(
            It.IsAny<User>(),
            "SecurePassword123"), Times.Once);
    }

    [Fact]
    public async Task RegisterAsync_ShouldReturnNull_WhenEmailAlreadyExists()
    {
        using var context = TestDbContextFactory.Create();

        context.Users.Add(CreateTestUser());
        await context.SaveChangesAsync();

        var hasher = new Mock<IPasswordHasher<User>>();

        var service = new AuthService(
            context,
            hasher.Object,
            CreateJwtService());

        var result = await service.RegisterAsync(new RegisterDto
        {
            FullName = "Another Customer",
            Email = " CUSTOMER@TEST.COM ",
            Password = "SecurePassword123"
        });

        Assert.Null(result);
        Assert.Single(await context.Users.ToListAsync());

        hasher.Verify(h => h.HashPassword(
            It.IsAny<User>(),
            It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task RegisterAsync_ShouldHashPassword_BeforeSavingUser()
    {
        using var context = TestDbContextFactory.Create();

        var hasher = new Mock<IPasswordHasher<User>>();

        hasher.Setup(h => h.HashPassword(
                It.IsAny<User>(),
                "MyPassword123"))
            .Returns("new-secure-hash");

        var service = new AuthService(
            context,
            hasher.Object,
            CreateJwtService());

        await service.RegisterAsync(new RegisterDto
        {
            FullName = "Hash Test",
            Email = "hash@test.com",
            Password = "MyPassword123"
        });

        var savedUser = await context.Users.SingleAsync();

        Assert.Equal("new-secure-hash", savedUser.PasswordHash);
    }

[Fact]
public async Task LoginAsync_ShouldIncrementFailedAttempts_WhenPasswordIsIncorrect()
{
    using var context = TestDbContextFactory.Create();

    var user = CreateTestUser();
    context.Users.Add(user);
    await context.SaveChangesAsync();

    var hasher = new Mock<IPasswordHasher<User>>();

    hasher.Setup(h => h.VerifyHashedPassword(
            It.IsAny<User>(),
            It.IsAny<string>(),
            "WrongPassword"))
        .Returns(PasswordVerificationResult.Failed);

    var clock = new TestTimeProvider();

    var service = new AuthService(
        context, hasher.Object, CreateJwtService(), clock);

    await service.LoginAsync(new LoginDto
    {
        Email = user.Email,
        Password = "WrongPassword"
    });

    Assert.Equal(1, user.FailedLoginAttempts);
    Assert.Null(user.LockoutEnd);
}

[Fact]
public async Task LoginAsync_ShouldLockAccount_AfterFiveFailedAttempts()
{
    using var context = TestDbContextFactory.Create();

    var user = CreateTestUser();
    context.Users.Add(user);
    await context.SaveChangesAsync();

    var hasher = new Mock<IPasswordHasher<User>>();

    hasher.Setup(h => h.VerifyHashedPassword(
            It.IsAny<User>(),
            It.IsAny<string>(),
            "WrongPassword"))
        .Returns(PasswordVerificationResult.Failed);

    var clock = new TestTimeProvider();

    var service = new AuthService(
        context, hasher.Object, CreateJwtService(), clock);

    for (int i = 0; i < 5; i++)
    {
        await service.LoginAsync(new LoginDto
        {
            Email = user.Email,
            Password = "WrongPassword"
        });
    }

    Assert.Equal(5, user.FailedLoginAttempts);
    Assert.Equal(
        clock.GetUtcNow().UtcDateTime.AddMinutes(15),
        user.LockoutEnd);

    // Even the correct password must be rejected during lockout.
    var result = await service.LoginAsync(new LoginDto
    {
        Email = user.Email,
        Password = "CorrectPassword123"
    });

    Assert.Null(result);

    hasher.Verify(
        h => h.VerifyHashedPassword(
            It.IsAny<User>(),
            It.IsAny<string>(),
            It.IsAny<string>()),
        Times.Exactly(5));
}

[Fact]
public async Task LoginAsync_ShouldResetAttempts_WhenLockoutExpires()
{
    using var context = TestDbContextFactory.Create();

    var user = CreateTestUser
        ();
    user.FailedLoginAttempts = 5;

    var clock = new TestTimeProvider();
    user.LockoutEnd = clock.GetUtcNow().UtcDateTime.AddMinutes(-1);

    context.Users.Add(user);
    await context.SaveChangesAsync();

    var hasher = new Mock<IPasswordHasher<User>>();

    hasher.Setup(h => h.VerifyHashedPassword(
            It.IsAny<User>(),
            It.IsAny<string>(),
            "WrongPassword"))
        .Returns(PasswordVerificationResult.Failed);

    var service = new AuthService(
        context, hasher.Object, CreateJwtService(), clock);

    await service.LoginAsync(new LoginDto
    {
        Email = user.Email,
        Password = "WrongPassword"
    });

    Assert.Equal(1, user.FailedLoginAttempts);
    Assert.Null(user.LockoutEnd);
}

[Fact]
public async Task LoginAsync_ShouldResetFailedAttempts_WhenLoginSucceeds()
{
    using var context = TestDbContextFactory.Create();

    var user = CreateTestUser();
    user.FailedLoginAttempts = 3;

    context.Users.Add(user);
    await context.SaveChangesAsync();

    var hasher = new Mock<IPasswordHasher<User>>();

    hasher.Setup(h => h.VerifyHashedPassword(
            It.IsAny<User>(),
            It.IsAny<string>(),
            "CorrectPassword123"))
        .Returns(PasswordVerificationResult.Success);

    var clock = new TestTimeProvider();

    var service = new AuthService(
        context, hasher.Object, CreateJwtService(), clock);

    var result = await service.LoginAsync(new LoginDto
    {
        Email = user.Email,
        Password = "CorrectPassword123"
    });

    Assert.NotNull(result);
    Assert.Equal(0, user.FailedLoginAttempts);
    Assert.Null(user.LockoutEnd);
}

[Fact]
public async Task LoginAsync_ShouldNotVerifyPassword_WhenAccountIsLocked()
{
    using var context = TestDbContextFactory.Create();

    var user = CreateTestUser();
    var clock = new TestTimeProvider();

    user.FailedLoginAttempts = 5;
    user.LockoutEnd = clock.GetUtcNow().UtcDateTime.AddMinutes(10);

    context.Users.Add(user);
    await context.SaveChangesAsync();

    var hasher = new Mock<IPasswordHasher<User>>();

    var service = new AuthService(
        context, hasher.Object, CreateJwtService(), clock);

    var result = await service.LoginAsync(new LoginDto
    {
        Email = user.Email,
        Password = "CorrectPassword123"
    });

    Assert.Null(result);

    hasher.Verify(
        h => h.VerifyHashedPassword(
            It.IsAny<User>(),
            It.IsAny<string>(),
            It.IsAny<string>()),
        Times.Never);
}

// Controllable clock for deterministic lockout tests.
private sealed class TestTimeProvider : TimeProvider
{
    private readonly DateTimeOffset _now =
        new(2026, 12, 19, 6, 0, 0, TimeSpan.Zero);

    public override DateTimeOffset GetUtcNow()
    {
        return _now;
    }
}


}
