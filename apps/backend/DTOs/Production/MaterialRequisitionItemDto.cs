namespace TPCS.Api.DTOs.Production;

public class MaterialRequisitionItemDto
{
    public Guid Id { get; set; }
    public int Seq { get; set; }
    public string? MaterialCode { get; set; }
    public string? LocationCode { get; set; }
    public string? LotNo { get; set; }
    public DateOnly? ProductionDate { get; set; }
    public DateOnly? RequisitionDate { get; set; }
    public decimal? Amount { get; set; }
    public string? Remark { get; set; }
    public DateTime? CreatedAt { get; set; }
    public string? CreatedBy { get; set; }
}
