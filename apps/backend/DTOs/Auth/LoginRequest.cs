using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Auth;

public class LoginRequest
{
    [Required]
    public string UsernameOrEmail { get; set; } = null!;

    [Required]
    public string Password { get; set; } = null!;

    public bool ForceLogin { get; set; } = false;
}
