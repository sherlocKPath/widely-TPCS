namespace TPCS.Api.DTOs.Production;

public class CutRecordDto
{
    public DateTime CuttingDate { get; set; }
    public string? MachineCode { get; set; }
    public int QtyA { get; set; }
    public int QtyB { get; set; }
    public int QtyDefect { get; set; }
}
