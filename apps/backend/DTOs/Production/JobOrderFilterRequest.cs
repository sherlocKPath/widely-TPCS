namespace TPCS.Api.DTOs.Production;

public class JobOrderFilterRequest
{
    public string? JobNo { get; set; }
    public string? ProductCode { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string? Status { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 7;
    public string? Search { get; set; } 
}
