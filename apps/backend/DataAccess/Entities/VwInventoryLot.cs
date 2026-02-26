namespace TPCS.Api.DataAccess.Entities;

public partial class VwInventoryLot
{
    public string ItemCode { get; set; } = null!;

    public string LocationCode { get; set; } = null!;

    public string LotNo { get; set; } = null!;

    public string? SeqNo { get; set; }

    public double? StartStockQty { get; set; }

    public double? CurrentStockQty { get; set; }
}
