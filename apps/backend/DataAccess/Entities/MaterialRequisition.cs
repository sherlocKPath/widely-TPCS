using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class MaterialRequisition
{
    public Guid Id { get; set; }

    public Guid JobOrderId { get; set; }

    public string? JobNo { get; set; }

    public string? MaterialCode { get; set; }

    public string? MaterialName { get; set; }

    public string? LotNo { get; set; }

    public DateOnly? ProductionDate { get; set; }

    public DateOnly? RequisitionDate { get; set; }

    public string? ProductCode { get; set; }

    public decimal? Amount { get; set; }

    public string? Remark { get; set; }

    public string? LocationCode { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual JobOrder JobOrder { get; set; } = null!;
}
