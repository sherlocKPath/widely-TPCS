using System.ComponentModel.DataAnnotations;

namespace TPCS.Api.DTOs.PackSize;

public class UpdatePackSizeRequest
{
    [MaxLength(50)]
    public string? PackSizeCode { get; set; }

    [MaxLength(100)]
    public string? PackSizeDesc { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "Amount ต้องมากกว่า 0")]
    public int? Amount { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "PackAmount ต้องมากกว่า 0")]
    public int? PackAmount { get; set; }
}
