
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using HelpDesk.Api.Models;
using HelpDesk.Api.Services;
using Microsoft.Extensions.Configuration;

namespace HelpDesk.Tests;

public class JwtServiceTests
{
    private const string ValidKey =
        "ThisIsATestSecretKeyWithAtLeast32Chars!";

    private static IConfiguration CreateConfiguration(
        string? key = null,
        string? issuer = "HelpDesk.Tests",
        string? audience = "HelpDesk.Tests.Client",
        string? expiry = "30")
    {
        var settings = new Dictionary<string, string?>
        {
            ["Jwt:Key"] = key ?? ValidKey,
            ["Jwt:Issuer"] = issuer,
            ["Jwt:Audience"] = audience,
            ["Jwt:ExpiryInMinutes"] = expiry
        };

        return new ConfigurationBuilder()
            .AddInMemoryCollection(settings)
            .Build();
    }

    private sealed class FakeTimeProvider : TimeProvider
    {
        private readonly DateTimeOffset _utcNow;

        public FakeTimeProvider(DateTimeOffset utcNow)
        {
            _utcNow = utcNow;
        }

        public override DateTimeOffset GetUtcNow()
        {
            return _utcNow;
        }
    }

    [Fact]
    public void GenerateToken_ValidUser_ReturnsValidTokenClaims()
    {
        var service = new JwtService(CreateConfiguration());

        var user = new User
        {
            Id = 10,
            FullName = "Test User",
            Email = "test@example.com",
            Role = "Customer"
        };

        var tokenString = service.GenerateToken(user);

        var token = new JwtSecurityTokenHandler()
            .ReadJwtToken(tokenString);

        Assert.Equal("HelpDesk.Tests", token.Issuer);
        Assert.Contains("HelpDesk.Tests.Client", token.Audiences);

        Assert.Contains(token.Claims, c =>
            c.Type == ClaimTypes.NameIdentifier && c.Value == "10");

        Assert.Contains(token.Claims, c =>
            c.Type == ClaimTypes.Name && c.Value == "Test User");

        Assert.Contains(token.Claims, c =>
            c.Type == ClaimTypes.Email &&
            c.Value == "test@example.com");

        Assert.Contains(token.Claims, c =>
            c.Type == ClaimTypes.Role && c.Value == "Customer");
    }

    [Fact]
    public void GenerateToken_UsesConfiguredExpiry()
    {
        var now = new DateTimeOffset(
            2026, 12, 18, 10, 0, 0, TimeSpan.Zero);

        var timeProvider = new FakeTimeProvider(now);

        var service = new JwtService(
            CreateConfiguration(expiry: "30"),
            timeProvider);

        var user = new User
        {
            Id = 1,
            FullName = "Test User",
            Email = "test@example.com",
            Role = "Customer"
        };

        var token = new JwtSecurityTokenHandler()
            .ReadJwtToken(service.GenerateToken(user));

        Assert.Equal(now.UtcDateTime, token.ValidFrom);
        Assert.Equal(now.AddMinutes(30).UtcDateTime, token.ValidTo);
    }

    [Fact]
    public void Constructor_WeakSigningKey_ThrowsException()
    {
        var configuration = CreateConfiguration(key: "short-key");

        Assert.Throws<InvalidOperationException>(
            () => new JwtService(configuration));
    }

    [Fact]
    public void Constructor_MissingSigningKey_ThrowsException()
    {
        var configuration = CreateConfiguration(key: null);

        // Explicitly remove the key to simulate missing configuration.
        var settings = new Dictionary<string, string?>
        {
            ["Jwt:Issuer"] = "HelpDesk.Tests",
            ["Jwt:Audience"] = "HelpDesk.Tests.Client",
            ["Jwt:ExpiryInMinutes"] = "30"
        };

        configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(settings)
            .Build();

        Assert.Throws<InvalidOperationException>(
            () => new JwtService(configuration));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Constructor_MissingIssuer_ThrowsException(string? issuer)
    {
        var configuration = CreateConfiguration(issuer: issuer);

        Assert.Throws<InvalidOperationException>(
            () => new JwtService(configuration));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Constructor_MissingAudience_ThrowsException(string? audience)
    {
        var configuration = CreateConfiguration(audience: audience);

        Assert.Throws<InvalidOperationException>(
            () => new JwtService(configuration));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("invalid")]
    [InlineData("0")]
    [InlineData("-10")]
    [InlineData("1441")]
    [InlineData("NaN")]
    [InlineData("Infinity")]
    public void Constructor_InvalidExpiry_ThrowsException(string? expiry)
    {
        var configuration = CreateConfiguration(expiry: expiry);

        Assert.Throws<InvalidOperationException>(
            () => new JwtService(configuration));
    }

    [Fact]
    public void Constructor_MaximumAllowedExpiry_IsAccepted()
    {
        var configuration = CreateConfiguration(expiry: "1440");

        var exception = Record.Exception(
            () => new JwtService(configuration));

        Assert.Null(exception);
    }
}
