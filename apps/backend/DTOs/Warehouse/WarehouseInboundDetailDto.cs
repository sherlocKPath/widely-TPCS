namespace TPCS.Api.DTOs.Warehouse;

public class WarehouseInboundDetailDto
{
    public Guid Id { get; set; }
    public DateTime Date { get; set; }
    public List<WarehouseInboundDetailItemDto> Items { get; set; } = new();
}

public class WarehouseInboundDetailItemDto
{
    public Guid Id { get; set; }
    public required string ProductCode { get; set; }
    public string? ProductName { get; set; }
    public string? ProductShortName { get; set; }
    public Guid? JobOrderId { get; set; }
    public string? JobNo { get; set; }
    public string? JobStatusCode { get; set; }
    public required string Location { get; set; }
    public string? LocationName { get; set; }
    public int QtyPerBox { get; set; }
    public int? PieceQty { get; set; }
    public string? Remark { get; set; }
    public int? RemainderQty { get; set; }
    public List<int?> Slots { get; set; } = new(); // เก็บยอดของ Slot 1-17
}