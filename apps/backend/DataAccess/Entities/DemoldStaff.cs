using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class DemoldStaff
{
    public Guid Id { get; set; }

    public Guid DemoldId { get; set; }

    public Guid DemoldItemId { get; set; }

    public Guid StaffId { get; set; }

    public int? QtyA { get; set; }

    public int? QtyB { get; set; }

    public int? QtySum { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual Demold Demold { get; set; } = null!;

    public virtual DemoldItem DemoldItem { get; set; } = null!;

    public virtual Staff Staff { get; set; } = null!;
}
