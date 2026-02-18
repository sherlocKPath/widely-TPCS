namespace TPCS.Api.DTOs.Production;

public class CuttingListDto
{
    public string Id { get; set; } = null!;
    public string JobNo { get; set; } = null!;
    public string ProductCode { get; set; } = null!;
    public string? ProductShortName { get; set; }
    public string MachineCode { get; set; } = null!;
    public DateOnly MfgDate { get; set; }
    public string StartTime { get; set; } = null!;
    public string EndTime { get; set; } = null!;
    public string Shift { get; set; } = null!;
    public int TotalA { get; set; }
    public int TotalB { get; set; }
    public string? CreatedBy { get; set; }
    public string? UpdatedBy { get; set; }
}
