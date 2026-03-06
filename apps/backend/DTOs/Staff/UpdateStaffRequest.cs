using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Staff;

public class UpdateStaffRequest
{

    [MaxLength(150)]
    public string? StaffName { get; set; }

    public bool? IsActive { get; set; }
}
