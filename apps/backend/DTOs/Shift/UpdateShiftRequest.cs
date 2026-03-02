using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Shift;

public class UpdateShiftRequest
{
    [MaxLength(50)]
    public string? Name { get; set; }

    [RegularExpression(@"^\d{2}:\d{2}$", ErrorMessage = "รูปแบบเวลาไม่ถูกต้อง (HH:mm)")]
    public string? StartTime { get; set; }

    [RegularExpression(@"^\d{2}:\d{2}$", ErrorMessage = "รูปแบบเวลาไม่ถูกต้อง (HH:mm)")]
    public string? EndTime { get; set; }

    public bool? IsActive { get; set; }

    [MaxLength(255)]
    public string? Description { get; set; }
}
