using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.Shift;

public class CreateShiftRequest
{
    [Required(ErrorMessage = "กรุณาระบุชื่อกะ")]
    [MaxLength(50)]
    public string Name { get; set; } = null!;

    [Required(ErrorMessage = "กรุณาระบุเวลาเริ่ม")]
    [RegularExpression(@"^\d{2}:\d{2}$", ErrorMessage = "รูปแบบเวลาไม่ถูกต้อง (HH:mm)")]
    public string StartTime { get; set; } = null!;

    [Required(ErrorMessage = "กรุณาระบุเวลาสิ้นสุด")]
    [RegularExpression(@"^\d{2}:\d{2}$", ErrorMessage = "รูปแบบเวลาไม่ถูกต้อง (HH:mm)")]
    public string EndTime { get; set; } = null!;

    public bool IsActive { get; set; } = true;

    [MaxLength(255)]
    public string? Description { get; set; }
}
