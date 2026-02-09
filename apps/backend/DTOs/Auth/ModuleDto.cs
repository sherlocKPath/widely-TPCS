namespace TPCS.Api.DTOs.Auth;

public class ModuleDto
{
    public string Code { get; set; } = null!;
    public string? ParentId { get; set; }
    public string? Title { get; set; }
    public string? SubTitle { get; set; }
    public string? ModuleType { get; set; }
    public string? Path { get; set; }
    public string? Icon { get; set; }
    public int? Sort { get; set; }
    public ModulePermissions Permissions { get; set; } = new();
    public List<ModuleDto> Children { get; set; } = [];
}

public class ModulePermissions
{
    public bool IsAccess { get; set; }
    public bool IsCreate { get; set; }
    public bool IsEdit { get; set; }
    public bool IsView { get; set; }
    public bool IsDelete { get; set; }
}
