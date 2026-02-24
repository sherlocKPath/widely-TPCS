namespace TPCS.Api.DTOs.Production;

public class SaveCuttingRequest
{
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string? Remark { get; set; }
    public List<SaveCuttingItemRequest> Items { get; set; } = [];
    public List<SaveCuttingStaffRequest> Staffs { get; set; } = [];
}

public class SaveCuttingItemRequest
{
    public Guid? Id { get; set; }
    public Guid JobOrderId { get; set; }
    public string? JobNo { get; set; }
    public string ProductCode { get; set; } = null!;
    public string MachineCode { get; set; } = null!;
}

public class SaveCuttingStaffRequest
{
    public Guid StaffId { get; set; }
    public List<SaveCuttingPerformanceRequest> Performances { get; set; } = [];
}

public class SaveCuttingPerformanceRequest
{
    public Guid? Id { get; set; }
    public int ItemIndex { get; set; }
    public int? QtyA { get; set; }
    public int? QtyB { get; set; }
}
