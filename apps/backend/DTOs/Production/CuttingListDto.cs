namespace TPCS.Api.DTOs.Production;

public class CuttingListDto
{
    public Guid Id { get; set; }
    public DateOnly CuttingDate { get; set; }
    public string? ShiftName { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string? Remark { get; set; }
    public string? CreatedBy { get; set; }
    public string? UpdatedBy { get; set; }
    public int ItemCount { get; set; }
    public int StaffCount { get; set; }
    public int TotalQty { get; set; }
    public List<CuttingItemSummaryDto> Items { get; set; } = [];
}

public class CuttingItemSummaryDto
{
    public Guid Id { get; set; }
    public string? JobNo { get; set; }
    public string ProductCode { get; set; } = null!;
    public string? ProductShortName { get; set; }
    public string MachineCode { get; set; } = null!;
    public int TotalA { get; set; }
    public int TotalB { get; set; }
}
