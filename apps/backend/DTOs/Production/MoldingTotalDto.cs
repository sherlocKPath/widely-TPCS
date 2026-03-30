namespace TPCS.Api.DTOs.Production;

public class MoldingTotalDto
{
    public Guid JobOrderId { get; set; }
    public string? JobNo { get; set; }
    public int TotalQtyA { get; set; }
    public int TotalQtyB { get; set; }
    public int TotalQty => TotalQtyA + TotalQtyB;
}
