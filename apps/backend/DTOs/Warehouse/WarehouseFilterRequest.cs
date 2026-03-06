using TPCS.Api.DTOs.Common; // อย่าลืม using นี้สำหรับ PaginationRequest

namespace TPCS.Api.DTOs.Warehouse;

public class WarehouseInboundFilterRequest : PaginationRequest
{
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
}

public class PaginationRequest
{
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}