namespace TPCS.Api.DTOs.Production;

public class DemoldListDto
{
    public Guid Id { get; set; }
    public DateOnly DemoldDate { get; set; }
    public string? ShiftName { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string? Remark { get; set; }
    public string? CreatedBy { get; set; }
    public string? UpdatedBy { get; set; }
    public int ItemCount { get; set; }
    public int StaffCount { get; set; }
    public int TotalQty { get; set; }
    public List<DemoldItemSummaryDto> Items { get; set; } = [];
}

public class CreateDemoldResponse
{
    public Guid Id { get; set; }
}

public class DemoldItemSummaryDto
{
    public Guid Id { get; set; }
    public string? JobNo { get; set; }
    public string ProductCode { get; set; } = null!;
    public string? ProductShortName { get; set; }
    public string? PackSizeCode { get; set; }
    public int PackSizeAmount { get; set; }
    public int StaffCount { get; set; }
    public int TotalQty { get; set; }
}
