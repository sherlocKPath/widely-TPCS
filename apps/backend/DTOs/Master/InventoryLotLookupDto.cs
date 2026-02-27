namespace TPCS.Api.DTOs.Master;

public class InventoryLotLookupDto
{
    public string LotNo { get; set; } = null!;
    public string? SeqNo { get; set; }
    public double? CurrentStockQty { get; set; }
}
