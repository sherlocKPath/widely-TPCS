using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class CuttingItem
{
    public Guid Id { get; set; }

    public Guid CuttingId { get; set; }

    public Guid JobOrderId { get; set; }

    public string? JobNo { get; set; }

    public string ProductCode { get; set; } = null!;

    public string MachineCode { get; set; } = null!;

    public DateTime? CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual Cutting Cutting { get; set; } = null!;

    public virtual ICollection<CuttingStaff> CuttingStaffs { get; set; } = new List<CuttingStaff>();

    public virtual JobOrder JobOrder { get; set; } = null!;

    public virtual Machine MachineCodeNavigation { get; set; } = null!;
}
