namespace TPCS.Api.DTOs.Role;

public class RoleListDto
{
    public string Code { get; set; } = null!;
    public string? Description { get; set; }
    public int UserCount { get; set; }
}
