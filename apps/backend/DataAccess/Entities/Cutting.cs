using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class Cutting
{
    public Guid Id { get; set; }

    public DateOnly CuttingDate { get; set; }

    public int ShiftId { get; set; }

    public TimeOnly StartTime { get; set; }

    public TimeOnly EndTime { get; set; }

    public string? Remark { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual ICollection<CuttingItem> CuttingItems { get; set; } = new List<CuttingItem>();

    public virtual ICollection<CuttingStaff> CuttingStaffs { get; set; } = new List<CuttingStaff>();

    public virtual Shift Shift { get; set; } = null!;
}
