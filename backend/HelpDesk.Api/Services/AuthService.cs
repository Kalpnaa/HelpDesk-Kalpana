
using HelpDesk.Api.Data;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Interfaces;
using HelpDesk.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace HelpDesk.Api.Services;

public class AuthService : IAuthService
{
    private const int MaxFailedLoginAttempts = 5;
    private static readonly TimeSpan LockoutDuration =
        TimeSpan.FromMinutes(15);

    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly JwtService _jwtService;
    private readonly TimeProvider _timeProvider;

    public AuthService(
        ApplicationDbContext context,
        IPasswordHasher<User> passwordHasher,
        JwtService jwtService,
        TimeProvider? timeProvider = null)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _jwtService = jwtService;
        _timeProvider = timeProvider ?? TimeProvider.System;
    }

    public async Task<RegisterResponseDto?> RegisterAsync(
        RegisterDto registerDto)
    {
        string email = registerDto.Email.Trim().ToLowerInvariant();

        bool emailExists = await _context.Users
            .AnyAsync(u => u.Email == email);

        if (emailExists)
        {
            return null;
        }

        var user = new User
        {
            FullName = registerDto.FullName.Trim(),
            Email = email,
            Role = "Customer",
            CreatedAt = _timeProvider.GetUtcNow().UtcDateTime
        };

        user.PasswordHash = _passwordHasher.HashPassword(
            user,
            registerDto.Password);

        _context.Users.Add(user);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException exception)
            when (IsDuplicateEmailException(exception))
        {
            return null;
        }

        return new RegisterResponseDto
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role
        };
    }

    public async Task<LoginResponseDto?> LoginAsync(LoginDto loginDto)
    {
        string email = loginDto.Email.Trim().ToLowerInvariant();

        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Email == email);

        if (user == null)
        {
            return null;
        }

        var now = _timeProvider.GetUtcNow().UtcDateTime;

        // Reject login while the account is locked.
        if (user.LockoutEnd.HasValue && user.LockoutEnd.Value > now)
        {
            return null;
        }

        // Reset an expired lockout before checking the password.
        bool accountStateChanged = false;

        if (user.LockoutEnd.HasValue)
        {
            user.LockoutEnd = null;
            user.FailedLoginAttempts = 0;
            accountStateChanged = true;
        }

        var passwordResult = _passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            loginDto.Password);

        if (passwordResult == PasswordVerificationResult.Failed)
        {
            user.FailedLoginAttempts++;

            if (user.FailedLoginAttempts >= MaxFailedLoginAttempts)
            {
                user.LockoutEnd = now.Add(LockoutDuration);
            }

            await _context.SaveChangesAsync();

            return null;
        }

        // Successful login resets previous failed attempts.
        if (user.FailedLoginAttempts > 0)
        {
            user.FailedLoginAttempts = 0;
            accountStateChanged = true;
        }

        // Upgrade the stored password hash when required.
        if (passwordResult == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = _passwordHasher.HashPassword(
                user,
                loginDto.Password);

            accountStateChanged = true;
        }

        if (accountStateChanged)
        {
            await _context.SaveChangesAsync();
        }

        return new LoginResponseDto
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role,
            Token = _jwtService.GenerateToken(user)
        };
    }

    private static bool IsDuplicateEmailException(
        DbUpdateException exception)
    {
        return exception.InnerException is SqlException sqlException
            && (sqlException.Number == 2601 ||
                sqlException.Number == 2627);
    }
}
