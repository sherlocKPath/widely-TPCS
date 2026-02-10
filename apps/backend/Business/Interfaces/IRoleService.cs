using TPCS.Api.DTOs.Auth;
using TPCS.Api.DTOs.Role;

namespace TPCS.Api.Business.Interfaces;

public interface IRoleService
{
    Task<List<RoleListDto>> GetAllRolesAsync(string? search);
    Task<RoleListDto> CreateRoleAsync(CreateRoleRequest request);
    Task UpdateRoleAsync(string code, UpdateRoleRequest request);
    Task DeleteRoleAsync(string code);
    Task<RolePermissionDto> GetRolePermissionsAsync(string roleCode);
    Task SaveRolePermissionsAsync(string roleCode, List<ModulePermissionDto> modules);
    Task<List<ModuleDto>> GetAllModulesAsync();
}
