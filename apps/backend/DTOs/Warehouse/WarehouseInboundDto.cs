namespace TPCS.Api.DTOs.Warehouse;

public class WarehouseDailySummaryDto
{
    public required Guid Id { get; set; } // เพิ่ม ID
    public DateTime Date { get; set; }
    public int ProductCount { get; set; }
    public int JobCount { get; set; }
    public int TotalBoxes { get; set; }
    public int TotalPcs { get; set; }
}