namespace TPCS.Api.DTOs.Production;

public class CuttingDetailDto
{
    public Guid Id { get; set; }
    public DateOnly CuttingDate { get; set; }
    public int ShiftId { get; set; }
    public string? ShiftName { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string? Remark { get; set; }
    public string? CreatedBy { get; set; }
    public List<CuttingItemDetailDto> Items { get; set; } = [];
    public List<CuttingStaffDetailDto> Staffs { get; set; } = [];
}

public class CuttingItemDetailDto
{
    public Guid Id { get; set; }
    public Guid JobOrderId { get; set; }
    public string? JobNo { get; set; }
    public string ProductCode { get; set; } = null!;
    public string? ProductShortName { get; set; }
    public string MachineCode { get; set; } = null!;
    public string JobStatusCode { get; set; } = "";
}

public class CuttingStaffDetailDto
{
    public Guid StaffId { get; set; }
    public string StaffName { get; set; } = null!;
    public List<CuttingPerformanceDto> Performances { get; set; } = [];
}

public class CuttingPerformanceDto
{
    public Guid? Id { get; set; }
    public Guid CuttingItemId { get; set; }
    public int? QtyA { get; set; }
    public int? QtyB { get; set; }
}

public class MachineLookupDto
{
    public string MachineCode { get; set; } = null!;
    public string? MachineName { get; set; }
}
