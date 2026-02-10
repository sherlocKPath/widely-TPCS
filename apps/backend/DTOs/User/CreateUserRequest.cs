using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.User;

public class CreateUserRequest
{
    [Required]
    public string Username { get; set; } = null!;

    [Required]
    public string Password { get; set; } = null!;

    public string? Fname { get; set; }
    public string? Lname { get; set; }
    public string? Email { get; set; }

    [Required]
    public string RoleCode { get; set; } = null!;

    public bool IsActive { get; set; } = true;
}
