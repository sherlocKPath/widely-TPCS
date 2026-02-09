using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Role;

public class CreateRoleRequest
{
    [Required]
    public string Code { get; set; } = null!;

    public string? Description { get; set; }
}
