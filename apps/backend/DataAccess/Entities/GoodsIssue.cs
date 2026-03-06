using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

/// <summary>
/// Warehouse Outbound header — mirrors GoodsReceipt (Inbound).
/// Requires table: goods_issue in MySQL.
/// </summary>
public partial class GoodsIssue
{
    public Guid Id { get; set; }

    public DateOnly IssueDate { get; set; }

    public string? Remark { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual ICollection<GoodsIssueItem> GoodsIssueItems { get; set; } = new List<GoodsIssueItem>();
}
