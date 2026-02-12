using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class JobOrder
{
    public string JobNo { get; set; } = null!;

    public string ProductCode { get; set; } = null!;

    public string? ProductName { get; set; }

    public decimal OrderQty { get; set; }

    public DateOnly OrderDate { get; set; }

    public string JobStatus { get; set; } = null!;

    public string? MaterialCode { get; set; }

    public bool IsCancelled { get; set; }

    public string? Remark { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual JobStatus JobStatusNavigation { get; set; } = null!;
}
