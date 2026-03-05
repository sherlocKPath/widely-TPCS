namespace TPCS.Api.DTOs.Production;

public class ProductionOrderFilterRequest
{
    public string? JobNo { get; set; }
    public string? ProductCode { get; set; }
    public string? MachineCode { get; set; }
    public string? Shift { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string? Status { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}
