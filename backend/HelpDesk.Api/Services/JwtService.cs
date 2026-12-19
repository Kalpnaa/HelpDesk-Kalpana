
using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using HelpDesk.Api.Models;
using Microsoft.IdentityModel.Tokens;

namespace HelpDesk.Api.Services;

public class JwtService
{
    private readonly string _issuer;
    private readonly string _audience;
    private readonly SymmetricSecurityKey _securityKey;
    private readonly TimeProvider _timeProvider;
    private readonly double _expiryInMinutes;

    public JwtService(
        IConfiguration configuration,
        TimeProvider? timeProvider = null)
    {
        var jwtKey = configuration["Jwt:Key"];

        if (string.IsNullOrWhiteSpace(jwtKey) ||
            Encoding.UTF8.GetByteCount(jwtKey) < 32)
        {
            throw new InvalidOperationException(
                "JWT Key must contain at least 32 UTF-8 bytes.");
        }

        _issuer = configuration["Jwt:Issuer"]
            ?? throw new InvalidOperationException(
                "JWT Issuer is not configured.");

        _audience = configuration["Jwt:Audience"]
            ?? throw new InvalidOperationException(
                "JWT Audience is not configured.");

        if (string.IsNullOrWhiteSpace(_issuer) ||
            string.IsNullOrWhiteSpace(_audience))
        {
            throw new InvalidOperationException(
                "JWT Issuer and Audience cannot be empty.");
        }

        if (!double.TryParse(
                configuration["Jwt:ExpiryInMinutes"],
                NumberStyles.Float,
                CultureInfo.InvariantCulture,
                out _expiryInMinutes) ||
            double.IsNaN(_expiryInMinutes) ||
            double.IsInfinity(_expiryInMinutes) ||
            _expiryInMinutes <= 0 ||
            _expiryInMinutes > 1440)
        {
            throw new InvalidOperationException(
                "JWT ExpiryInMinutes must be greater than 0 and no more than 1440.");
        }

        _securityKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(jwtKey));

        _timeProvider = timeProvider ?? TimeProvider.System;
    }

    public string GenerateToken(User user)
    {
        var credentials = new SigningCredentials(
            _securityKey,
            SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.FullName),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var now = _timeProvider.GetUtcNow().UtcDateTime;

        var token = new JwtSecurityToken(
            issuer: _issuer,
            audience: _audience,
            claims: claims,
            notBefore: now,
            expires: now.AddMinutes(_expiryInMinutes),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
