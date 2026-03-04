using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Auth;
using TPCS.Api.DTOs.Common;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly ILogger<AuthController> _logger;

    public AuthController(IAuthService authService, ILogger<AuthController> logger)
    {
        _authService = authService;
        _logger = logger;
    }

    [HttpPost("login")]
    public async Task<ActionResult<ApiResponse<LoginResponse>>> Login([FromBody] LoginRequest request)
    {
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        try
        {
            var result = await _authService.LoginAsync(request);

            _logger.LogInformation(
                "Login success: User={User} IP={IP}",
                request.UsernameOrEmail, ip);

            return Ok(ApiResponse<LoginResponse>.Ok(result!, "เข้าสู่ระบบสำเร็จ"));
        }
        catch (UnauthorizedAccessException ex)
        {
            _logger.LogWarning(
                "Login failed: User={User} Reason={Reason} IP={IP}",
                request.UsernameOrEmail, ex.Message, ip);

            return Unauthorized(ApiResponse<LoginResponse>.Fail(ex.Message));
        }
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<ApiResponse<LoginResponse>>> Me()
    {
        var userIdClaim = User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
            ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !Guid.TryParse(userIdClaim, out var userId))
            return Unauthorized(ApiResponse<LoginResponse>.Fail("Invalid token"));

        var result = await _authService.GetCurrentUserAsync(userId);
        if (result == null)
            return Unauthorized(ApiResponse<LoginResponse>.Fail("User not found"));

        return Ok(ApiResponse<LoginResponse>.Ok(result));
    }
}
