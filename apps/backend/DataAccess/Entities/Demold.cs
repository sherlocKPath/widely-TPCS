using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class Demold
{
    public Guid Id { get; set; }

    public DateOnly DemoldDate { get; set; }

    public int ShiftId { get; set; }

    public TimeOnly StartTime { get; set; }

    public TimeOnly EndTime { get; set; }

    public string? Remark { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual ICollection<DemoldItem> DemoldItems { get; set; } = new List<DemoldItem>();

    public virtual ICollection<DemoldStaff> DemoldStaffs { get; set; } = new List<DemoldStaff>();

    public virtual Shift Shift { get; set; } = null!;
}
