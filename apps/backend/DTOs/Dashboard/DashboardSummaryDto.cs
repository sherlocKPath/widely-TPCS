namespace TPCS.Api.DTOs.Dashboard;

public class DashboardSummaryDto
{
    public DateOnly Date { get; set; }
    public JobOrderSummary JobOrders { get; set; } = new();
    public MoldingSummary Molding { get; set; } = new();
    public WarehouseSummary Warehouse { get; set; } = new();
    public ProductionActivitySummary Activity { get; set; } = new();
}

public class JobOrderSummary
{
    public int Total { get; set; }        // ทั้งหมดที่ active (ไม่ cancelled)
    public int PendingMat { get; set; }   // status = PENDING_MAT
    public int MatIssued { get; set; }    // status = MAT_ISSUED
    public int InProduction { get; set; } // status = IN_PRODUCTION หรืออื่นๆ
}

public class MoldingSummary
{
    public int TotalRolls { get; set; }  // จำนวน ProductionRecord ของวันนี้
    public int TotalBoxes { get; set; }  // sum(QtyA + QtyB) ของวันนี้
}

public class WarehouseSummary
{
    public int TotalBoxes { get; set; }   // sum(TotalQty) ของ GoodsReceiptItem วันนี้
    public int TotalPieces { get; set; }  // sum(PieceQty) วันนี้
    public int ProductCount { get; set; } // unique ProductCode วันนี้
}

public class ProductionActivitySummary
{
    public int DemoldJobCount { get; set; }  // DemoldItem ของวันนี้
    public int CuttingJobCount { get; set; } // CuttingItem ของวันนี้
}
