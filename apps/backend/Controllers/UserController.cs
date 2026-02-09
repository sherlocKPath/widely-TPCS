using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Role;
using TPCS.Api.DTOs.User;

namespace TPCS.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class UserController : ControllerBase
{
    private readonly IUserService _userService;
    private readonly IRoleService _roleService;

    public UserController(IUserService userService, IRoleService roleService)
    {
        _userService = userService;
        _roleService = roleService;
    }

    private Guid GetCurrentUserId()
    {
        var userIdClaim = User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
            ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !Guid.TryParse(userIdClaim, out var userId))
            throw new UnauthorizedAccessException("Invalid token");
        return userId;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<UserListDto>>>> GetAll([FromQuery] string? search)
    {
        var users = await _userService.GetAllUsersAsync(search);
        return Ok(ApiResponse<List<UserListDto>>.Ok(users));
    }

    [HttpGet("roles")]
    public async Task<ActionResult<ApiResponse<List<RoleListDto>>>> GetRoles()
    {
        var roles = await _roleService.GetAllRolesAsync(null);
        return Ok(ApiResponse<List<RoleListDto>>.Ok(roles));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<UserDetailDto>>> GetById(Guid id)
    {
        try
        {
            var user = await _userService.GetUserByIdAsync(id);
            return Ok(ApiResponse<UserDetailDto>.Ok(user));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ApiResponse<UserDetailDto>.Fail(ex.Message));
        }
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<UserListDto>>> Create([FromBody] CreateUserRequest request)
    {
        try
        {
            var user = await _userService.CreateUserAsync(request);
            return Ok(ApiResponse<UserListDto>.Ok(user, "สร้างผู้ใช้สำเร็จ"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<UserListDto>.Fail(ex.Message));
        }
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ApiResponse<object>>> Update(Guid id, [FromBody] UpdateUserRequest request)
    {
        try
        {
            await _userService.UpdateUserAsync(id, request);
            return Ok(ApiResponse<object>.Ok(null!, "อัปเดตข้อมูลผู้ใช้สำเร็จ"));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ApiResponse<object>.Fail(ex.Message));
        }
    }

    [HttpDelete("{id:guid}")]
    public async Task<ActionResult<ApiResponse<object>>> Delete(Guid id)
    {
        try
        {
            var currentUserId = GetCurrentUserId();
            await _userService.DeleteUserAsync(id, currentUserId);
            return Ok(ApiResponse<object>.Ok(null!, "ลบผู้ใช้สำเร็จ"));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ApiResponse<object>.Fail(ex.Message));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<object>.Fail(ex.Message));
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(ApiResponse<object>.Fail(ex.Message));
        }
    }

    [HttpPost("{id:guid}/change-password")]
    public async Task<ActionResult<ApiResponse<object>>> ChangePassword(Guid id, [FromBody] ChangePasswordRequest request)
    {
        try
        {
            await _userService.ChangePasswordAsync(id, request);
            return Ok(ApiResponse<object>.Ok(null!, "เปลี่ยนรหัสผ่านสำเร็จ"));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ApiResponse<object>.Fail(ex.Message));
        }
    }

    [HttpPost("{id:guid}/reset-attempts")]
    public async Task<ActionResult<ApiResponse<object>>> ResetAttempts(Guid id)
    {
        try
        {
            await _userService.ResetLoginAttemptsAsync(id);
            return Ok(ApiResponse<object>.Ok(null!, "รีเซ็ตจำนวนครั้งเข้าสู่ระบบสำเร็จ"));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ApiResponse<object>.Fail(ex.Message));
        }
    }
}
