namespace TPCS.Api.DTOs.Report;

public class ReportFilterRequest
{
    public string? JobNo { get; set; }
    public string? ProductCode { get; set; }
    public string? StartDate { get; set; }
    public string? EndDate { get; set; }
    public bool ExcludeZeroDiff { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;

    /// <summary>Sort field name (camelCase ตรงกับ DTO property)</summary>
    public string? SortField { get; set; }

    /// <summary>"asc" or "desc" (default: desc)</summary>
    public string? SortDirection { get; set; }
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
    // กุญแจจับคู่ 2 ฝั่ง (ใช้แสดงใน tooltip ไม่ได้เป็นคอลัมน์)
    public string? JobNo { get; set; }

    // เบิกวัตถุดิบ (Material)
    public string? MaterialDate { get; set; }
    public string? MaterialProductCode { get; set; }
    public string? MaterialCode { get; set; }
    public string? MaterialLotNo { get; set; }
    public decimal MaterialAmount { get; set; }

    // ขึ้นรูป (Molding)
    public string? MoldingDate { get; set; }
    public string? MoldingProductCode { get; set; }
    public string? MoldingMaterialCode { get; set; }
    public string? MoldingLotNo { get; set; }
    public decimal MoldingRolls { get; set; }

    // ผลต่าง (null = ข้อมูลไม่ครบทั้ง 2 ด้าน)
    public decimal? Difference { get; set; }
}

public class MoldingVsMaterialSummaryDto
{
    public decimal TotalMaterialAmount { get; set; }
    public decimal TotalMoldingRolls { get; set; }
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
    // เข้าคลัง (Warehouse)
    public string? WarehouseDate { get; set; }
    public string? WarehouseProductCode { get; set; }
    public string? WarehouseJobNo { get; set; }
    public int WarehouseTotalPcs { get; set; }

    // แกะสินค้า (Demold)
    public string? DemoldDate { get; set; }
    public string? DemoldProductCode { get; set; }
    public string? DemoldJobNo { get; set; }
    public int DemoldTotalQty { get; set; }

    // ผลต่าง (null = ข้อมูลไม่ครบทั้ง 2 ด้าน)
    public int? Difference { get; set; }
}

public class DemoldVsWarehouseSummaryDto
{
    public int TotalWarehousePcs { get; set; }
    public int TotalDemoldQty { get; set; }
}
