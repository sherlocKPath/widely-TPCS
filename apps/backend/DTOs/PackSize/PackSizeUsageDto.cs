namespace TPCS.Api.DTOs.PackSize;

public class PackSizeUsageDto
{
    public Guid DemoldId { get; set; }
    public DateOnly DemoldDate { get; set; }
    public string? ShiftName { get; set; }
    public string? JobNo { get; set; }
    public string ProductCode { get; set; } = string.Empty;
    public int TotalQty { get; set; }
}
