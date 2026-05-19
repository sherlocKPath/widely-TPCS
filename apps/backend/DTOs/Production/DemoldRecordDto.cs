namespace TPCS.Api.DTOs.Production;

public class DemoldRecordDto
{
    public DateTime DemoldDate { get; set; }
    public int PackSizeAmount { get; set; }
    public int QtyA { get; set; }
    public int QtyB { get; set; }
    public int QtyDefect { get; set; }
}
