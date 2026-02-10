using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.User;

public class ChangePasswordRequest
{
    [Required]
    public string NewPassword { get; set; } = null!;
}
