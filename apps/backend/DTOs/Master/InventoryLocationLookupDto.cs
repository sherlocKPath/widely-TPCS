namespace TPCS.Api.DTOs.Master;

public class InventoryLocationLookupDto
{
    public string LocationCode { get; set; } = null!;
    public string? LocationName { get; set; }
    public double TotalStockQty { get; set; }
}
