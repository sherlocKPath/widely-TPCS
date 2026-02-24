namespace TPCS.Api.DTOs.Warehouse;

public class WarehouseInboundSaveRequest
{
    public Guid? Id { get; set; } // ถ้ามี ID = Update, ไม่มี = Create
    public DateTime ReceiptDate { get; set; }
    public string? Remark { get; set; }
    public List<WarehouseInboundSaveItemDto> Items { get; set; } = new();
}

public class WarehouseInboundSaveItemDto
{
    public Guid? Id { get; set; } // ถ้ามี ID = Update Item
    public string ProductCode { get; set; }
    public Guid? JobOrderId { get; set; }
    public string Location { get; set; }
    public int QtyPerBox { get; set; }
    public int? RemainderQty { get; set; }
    public List<int?> Slots { get; set; } = new(); // Array 17 slots
}