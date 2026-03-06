namespace TPCS.Api.DTOs.Production;

public class SaveDemoldRequest
{
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string? Remark { get; set; }
    public List<SaveDemoldItemRequest> Items { get; set; } = [];
    public List<SaveDemoldStaffRequest> Staffs { get; set; } = [];
}

public class SaveDemoldItemRequest
{
    public Guid? Id { get; set; }
    public Guid JobOrderId { get; set; }
    public string? JobNo { get; set; }
    public string ProductCode { get; set; } = null!;
    public Guid PackSizeId { get; set; }
    public int PackSizeAmount { get; set; }
}

public class SaveDemoldStaffRequest
{
    public Guid StaffId { get; set; }
    public List<SaveDemoldPerformanceRequest> Performances { get; set; } = [];
}

public class SaveDemoldPerformanceRequest
{
    public Guid? Id { get; set; }
    public int ItemIndex { get; set; }    // Index ของ item ใน Items[] array
    public int? QtyA { get; set; }
    public int? QtyB { get; set; }
}
