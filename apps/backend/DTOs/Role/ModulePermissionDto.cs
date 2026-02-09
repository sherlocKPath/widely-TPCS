namespace TPCS.Api.DTOs.Role;

public class ModulePermissionDto
{
    public string ModuleCode { get; set; } = null!;
    public bool IsAccess { get; set; }
    public bool IsCreate { get; set; }
    public bool IsEdit { get; set; }
    public bool IsView { get; set; }
    public bool IsDelete { get; set; }
}
