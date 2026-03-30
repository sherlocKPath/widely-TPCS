using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.PackSize;

public class CreatePackSizeRequest
{
    [Required]
    [MaxLength(50)]
    public string ProductCode { get; set; } = null!;

    [MaxLength(50)]
    public string? PackSizeCode { get; set; }

    [MaxLength(100)]
    public string? PackSizeDesc { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "Amount ต้องมากกว่า 0")]
    public int? Amount { get; set; }

    [Required(ErrorMessage = "PackAmount จำเป็นต้องกรอก")]
    [Range(1, int.MaxValue, ErrorMessage = "PackAmount ต้องมากกว่า 0")]
    public int? PackAmount { get; set; }
}
