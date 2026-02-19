using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Staff;

public class CreateStaffRequest
{
    [Required]
    [MaxLength(150)]
    public string StaffName { get; set; } = null!;

    public bool IsActive { get; set; } = true;
}
