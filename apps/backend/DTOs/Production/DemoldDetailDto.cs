namespace TPCS.Api.DTOs.Production;

public class DemoldDetailDto
{
    public Guid Id { get; set; }
    public DateOnly DemoldDate { get; set; }
    public int ShiftId { get; set; }
    public string? ShiftName { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string? Remark { get; set; }
    public string? CreatedBy { get; set; }
    public List<DemoldItemDetailDto> Items { get; set; } = [];
    public List<DemoldStaffDetailDto> Staffs { get; set; } = [];
}

public class DemoldItemDetailDto
{
    public Guid Id { get; set; }
    public Guid JobOrderId { get; set; }
    public string? JobNo { get; set; }
    public string ProductCode { get; set; } = null!;
    public string? ProductShortName { get; set; }
    public Guid PackSizeId { get; set; }
    public int PackSizeAmount { get; set; }
    public string JobStatusCode { get; set; } = "";
}

public class DemoldStaffDetailDto
{
    public Guid StaffId { get; set; }
    public string StaffName { get; set; } = null!;
    public List<DemoldPerformanceDto> Performances { get; set; } = [];
}

public class DemoldPerformanceDto
{
    public Guid? Id { get; set; }
    public Guid DemoldItemId { get; set; }
    public int? QtyA { get; set; }
    public int? QtyB { get; set; }
}

public class JobOrderLookupDto
{
    public Guid Id { get; set; }
    public string JobNo { get; set; } = null!;
    public string ProductCode { get; set; } = null!;
    public string? ProductShortName { get; set; }
}

public class PackSizeLookupDto
{
    public Guid Id { get; set; }
    public string? PackSizeCode { get; set; }
    public int Amount { get; set; }
    public int PackAmount { get; set; }
}
