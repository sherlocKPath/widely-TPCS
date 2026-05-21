namespace TPCS.Api.DTOs.Production;

public class MaterialRequisitionSaveRequest
{
    public Guid JobOrderId { get; set; }
    public string? JobNo { get; set; }
    public string? ProductCode { get; set; }
    public List<MaterialRequisitionItemRequest> Items { get; set; } = [];
}

public class MaterialRequisitionItemRequest
{
    public Guid? Id { get; set; }
    public string? MaterialCode { get; set; }
    public string? MaterialName { get; set; }
    public string? LocationCode { get; set; }
    public string? LotNo { get; set; }
    public DateOnly? ProductionDate { get; set; }
    public DateOnly? RequisitionDate { get; set; }
    public decimal? Amount { get; set; }
    public string? Remark { get; set; }
}
