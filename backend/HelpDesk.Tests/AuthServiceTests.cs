
using HelpDesk.Api.Data;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Models;
using HelpDesk.Api.Services;
using HelpDesk.Tests.Helpers;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Moq;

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
}
