using AuthService.Data;
using AuthService.DTOs;
using AuthService.Models;
using AuthService.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SharedKernel.Authentication;

namespace AuthService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AuthDbContext _dbContext;
    private readonly ITokenService _tokenService;
    private readonly ILogger<AuthController> _logger;

    public AuthController(AuthDbContext dbContext, ITokenService tokenService, ILogger<AuthController> logger)
    {
        _dbContext = dbContext;
        _tokenService = tokenService;
        _logger = logger;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var exists = await _dbContext.Users.AnyAsync(u => u.Email == normalizedEmail);
        if (exists)
        {
            _logger.LogWarning("Kayıt reddedildi: E-posta adresi zaten kayıtlı ({Email}).", normalizedEmail);
            return Conflict(new { message = "Bu e-posta adresiyle kayıtlı bir kullanıcı zaten mevcut." });
        }

        var passwordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = normalizedEmail,
            PasswordHash = passwordHash,
            Role = "Customer",
            CreatedAt = DateTime.UtcNow
        };

        _dbContext.Users.Add(user);

        try
        {
            await _dbContext.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            _logger.LogWarning(ex, "Eşzamanlı kayıt çakışması tespit edildi ({Email}).", normalizedEmail);
            return Conflict(new { message = "Bu e-posta adresiyle kayıtlı bir kullanıcı zaten mevcut." });
        }

        _logger.LogInformation("Yeni kullanıcı kaydı oluşturuldu: {UserId} ({Email}).", user.Id, user.Email);

        var (token, expiresAt) = _tokenService.GenerateToken(user);
        var response = new AuthResponse(user.Id, user.FullName, user.Email, user.Role, token, expiresAt);
        return StatusCode(StatusCodes.Status201Created, response);
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await _dbContext.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail);

        if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            _logger.LogWarning("Başarısız giriş denemesi ({Email}).", normalizedEmail);
            return Unauthorized(new { message = "E-posta veya şifre hatalı." });
        }

        _logger.LogInformation("Kullanıcı giriş yaptı: {UserId}.", user.Id);

        var (token, expiresAt) = _tokenService.GenerateToken(user);
        return Ok(new AuthResponse(user.Id, user.FullName, user.Email, user.Role, token, expiresAt));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> GetCurrentUser()
    {
        var userId = User.GetUserGuid();
        if (userId is null)
        {
            return Unauthorized(new { message = "Geçersiz kimlik belirteci." });
        }

        var user = await _dbContext.Users.FindAsync(userId.Value);
        if (user == null)
        {
            return NotFound(new { message = "Kullanıcı bulunamadı." });
        }

        return Ok(new
        {
            user.Id,
            user.FullName,
            user.Email,
            user.Role,
            user.CreatedAt
        });
    }
}
