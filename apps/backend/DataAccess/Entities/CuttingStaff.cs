using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class CuttingStaff
{
    public Guid Id { get; set; }

    public Guid CuttingId { get; set; }

    public Guid CuttingItemId { get; set; }

    public Guid StaffId { get; set; }

    public int? QtyA { get; set; }

    public int? QtyB { get; set; }

    public int? QtySum { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual Cutting Cutting { get; set; } = null!;

    public virtual CuttingItem CuttingItem { get; set; } = null!;

    public virtual Staff Staff { get; set; } = null!;
}
