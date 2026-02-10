namespace TPCS.Api.DTOs.Role;

public class RolePermissionDto
{
    public string RoleCode { get; set; } = null!;
    public List<ModulePermissionDto> Modules { get; set; } = [];
}
