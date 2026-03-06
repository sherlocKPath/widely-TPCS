using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class DemoldItem
{
    public Guid Id { get; set; }

    public Guid DemoldId { get; set; }

    public Guid JobOrderId { get; set; }

    public string? JobNo { get; set; }

    public string ProductCode { get; set; } = null!;

    public Guid PackSizeId { get; set; }

    public int PackSizeAmount { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual Demold Demold { get; set; } = null!;

    public virtual ICollection<DemoldStaff> DemoldStaffs { get; set; } = new List<DemoldStaff>();

    public virtual JobOrder JobOrder { get; set; } = null!;

    public virtual ItemPackSize PackSize { get; set; } = null!;
}
