using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DTOs.Auth;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Role;

namespace TPCS.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class RoleController : ControllerBase
{
    private readonly IRoleService _roleService;

    public RoleController(IRoleService roleService)
    {
        _roleService = roleService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<RoleListDto>>>> GetAll([FromQuery] string? search)
    {
        var roles = await _roleService.GetAllRolesAsync(search);
        return Ok(ApiResponse<List<RoleListDto>>.Ok(roles));
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<RoleListDto>>> Create([FromBody] CreateRoleRequest request)
    {
        try
        {
            var role = await _roleService.CreateRoleAsync(request);
            return Ok(ApiResponse<RoleListDto>.Ok(role, "สร้างบทบาทสำเร็จ"));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<RoleListDto>.Fail(ex.Message));
        }
    }

    [HttpPut("{code}")]
    public async Task<ActionResult<ApiResponse<object>>> Update(string code, [FromBody] UpdateRoleRequest request)
    {
        try
        {
            await _roleService.UpdateRoleAsync(code, request);
            return Ok(ApiResponse<object>.Ok(null!, "อัปเดตบทบาทสำเร็จ"));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ApiResponse<object>.Fail(ex.Message));
        }
    }

    [HttpDelete("{code}")]
    public async Task<ActionResult<ApiResponse<object>>> Delete(string code)
    {
        try
        {
            await _roleService.DeleteRoleAsync(code);
            return Ok(ApiResponse<object>.Ok(null!, "ลบบทบาทสำเร็จ"));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ApiResponse<object>.Fail(ex.Message));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<object>.Fail(ex.Message));
        }
    }

    [HttpGet("{code}/permissions")]
    public async Task<ActionResult<ApiResponse<RolePermissionDto>>> GetPermissions(string code)
    {
        var permissions = await _roleService.GetRolePermissionsAsync(code);
        return Ok(ApiResponse<RolePermissionDto>.Ok(permissions));
    }

    [HttpPut("{code}/permissions")]
    public async Task<ActionResult<ApiResponse<object>>> SavePermissions(
        string code, [FromBody] List<ModulePermissionDto> modules)
    {
        try
        {
            await _roleService.SaveRolePermissionsAsync(code, modules);
            return Ok(ApiResponse<object>.Ok(null!, "บันทึกสิทธิ์สำเร็จ"));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ApiResponse<object>.Fail(ex.Message));
        }
    }

    [HttpGet("modules")]
    public async Task<ActionResult<ApiResponse<List<ModuleDto>>>> GetModules()
    {
        var modules = await _roleService.GetAllModulesAsync();
        return Ok(ApiResponse<List<ModuleDto>>.Ok(modules));
    }
}
