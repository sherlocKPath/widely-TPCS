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
        var userAgent = Request.Headers["User-Agent"].ToString();
        try
        {
            var result = await _authService.LoginAsync(request, ip, userAgent);

            if (result!.HasActiveSession)
            {
                _logger.LogInformation(
                    "Login blocked (active session): User={User} IP={IP}",
                    request.UsernameOrEmail, ip);

                return Ok(ApiResponse<LoginResponse>.Ok(result, "มีผู้ใช้กำลังใช้งานอยู่"));
            }

            _logger.LogInformation(
                "Login success: User={User} IP={IP} ForceLogin={Force}",
                request.UsernameOrEmail, ip, request.ForceLogin);

            return Ok(ApiResponse<LoginResponse>.Ok(result, "เข้าสู่ระบบสำเร็จ"));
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
        var jti = User.FindFirst(JwtRegisteredClaimNames.Jti)?.Value;
        if (userIdClaim == null || !Guid.TryParse(userIdClaim, out var userId) || jti == null)
            return Unauthorized(ApiResponse<LoginResponse>.Fail("Invalid token"));

        var result = await _authService.GetCurrentUserAsync(userId, jti);
        if (result == null)
            return Unauthorized(ApiResponse<LoginResponse>.Fail("User not found"));

        return Ok(ApiResponse<LoginResponse>.Ok(result));
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<ActionResult<ApiResponse<object>>> Logout()
    {
        var userIdClaim = User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
            ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        var jti = User.FindFirst(JwtRegisteredClaimNames.Jti)?.Value;

        if (userIdClaim == null || !Guid.TryParse(userIdClaim, out var userId) || jti == null)
            return Unauthorized(ApiResponse<object>.Fail("Invalid token"));

        await _authService.LogoutAsync(userId, jti);
        return Ok(ApiResponse<object>.Ok(null, "ออกจากระบบสำเร็จ"));
    }

    [Authorize]
    [HttpPost("heartbeat")]
    public async Task<ActionResult<ApiResponse<object>>> Heartbeat()
    {
        var jti = User.FindFirst(JwtRegisteredClaimNames.Jti)?.Value;
        if (jti == null)
            return Unauthorized(ApiResponse<object>.Fail("Invalid token"));

        await _authService.HeartbeatAsync(jti);
        return Ok(ApiResponse<object>.Ok(null));
    }
}
