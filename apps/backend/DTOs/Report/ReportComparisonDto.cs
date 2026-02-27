namespace TPCS.Api.DTOs.Report;

public class ReportFilterRequest
{
    public string? JobNo { get; set; }
    public string? ProductCode { get; set; }
    public string? StartDate { get; set; }
    public string? EndDate { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}

// ── Report 1: ขึ้นรูป vs เบิกวัตถุดิบ ──

public class MoldingVsMaterialReportDto
{
    public List<MoldingVsMaterialItemDto> Items { get; set; } = [];
    public MoldingVsMaterialSummaryDto Summary { get; set; } = new();
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalPages { get; set; }
}

public class MoldingVsMaterialItemDto
{
    public Guid JobOrderId { get; set; }
    public string JobNo { get; set; } = null!;
    public string ProductCode { get; set; } = null!;
    public string? ProductName { get; set; }
    public decimal OrderQty { get; set; }

    // ขึ้นรูป (Molding)
    public int MoldingRecordCount { get; set; }     // จำนวน records
    public int MoldingQtyA { get; set; }            // ชิ้นงานดี A
    public int MoldingQtyB { get; set; }            // ชิ้นงานดี B
    public int MoldingQtyDefect { get; set; }       // ชิ้นงานเสีย
    public int MoldingTotalGood { get; set; }       // A + B

    // เบิกวัตถุดิบ (Material)
    public int MaterialItemCount { get; set; }      // จำนวนรายการเบิก
    public int MaterialTotalRolls { get; set; }     // จำนวนม้วนรวม

    // สถานะ
    public string StatusCode { get; set; } = null!;
    public string StatusName { get; set; } = null!;
}

public class MoldingVsMaterialSummaryDto
{
    public int TotalJobs { get; set; }
    public int TotalMoldingGood { get; set; }
    public int TotalMoldingDefect { get; set; }
    public int TotalMaterialRolls { get; set; }
    public int JobsWithMolding { get; set; }
    public int JobsWithMaterial { get; set; }
}

// ── Report 2: แกะสินค้า vs เข้าคลัง ──

public class DemoldVsWarehouseReportDto
{
    public List<DemoldVsWarehouseItemDto> Items { get; set; } = [];
    public DemoldVsWarehouseSummaryDto Summary { get; set; } = new();
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalPages { get; set; }
}

public class DemoldVsWarehouseItemDto
{
    public Guid JobOrderId { get; set; }
    public string JobNo { get; set; } = null!;
    public string ProductCode { get; set; } = null!;
    public string? ProductName { get; set; }
    public decimal OrderQty { get; set; }

    // แกะสินค้า (Demold)
    public int DemoldItemCount { get; set; }        // จำนวนรายการแกะ
    public int DemoldTotalQty { get; set; }         // จำนวนชิ้นแกะรวม (QtyA + QtyB from DemoldStaff)

    // เข้าคลัง (Warehouse)
    public int WarehouseItemCount { get; set; }     // จำนวนรายการเข้าคลัง
    public int WarehouseTotalBoxes { get; set; }    // จำนวนกล่อง
    public int WarehouseTotalPcs { get; set; }      // จำนวนชิ้น

    // สถานะ
    public string StatusCode { get; set; } = null!;
    public string StatusName { get; set; } = null!;
}

public class DemoldVsWarehouseSummaryDto
{
    public int TotalJobs { get; set; }
    public int TotalDemoldQty { get; set; }
    public int TotalWarehouseBoxes { get; set; }
    public int TotalWarehousePcs { get; set; }
    public int JobsWithDemold { get; set; }
    public int JobsWithWarehouse { get; set; }
}
