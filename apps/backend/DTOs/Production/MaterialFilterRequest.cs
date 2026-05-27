namespace TPCS.Api.DTOs.Production;

public class MaterialFilterRequest
{
    public string? JobNo { get; set; }
    public string? ProductCode { get; set; }
    public string? MatId { get; set; }
    public string? LotNo { get; set; }
    public DateTime? ReqStartDate { get; set; }
    public DateTime? ReqEndDate { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string? Status { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}
