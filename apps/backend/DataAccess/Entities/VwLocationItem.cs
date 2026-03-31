namespace TPCS.Api.DataAccess.Entities;

public partial class VwLocationItem
{
    public string ItemCode { get; set; } = null!;

    public string LocationCode { get; set; } = null!;

    public string? LocationName { get; set; }

    public double CurrentStockQty { get; set; }
}
