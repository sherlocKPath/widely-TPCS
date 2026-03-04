using System;

namespace TPCS.Api.DataAccess.Entities;

/// <summary>
/// Warehouse Outbound line item — mirrors GoodsReceiptItem (Inbound).
/// Requires table: goods_issue_item in MySQL.
/// </summary>
public partial class GoodsIssueItem
{
    public Guid Id { get; set; }

    public Guid GoodsIssueId { get; set; }

    public string ProductCode { get; set; } = null!;

    public Guid? JobOrderId { get; set; }

    public string? Location { get; set; }

    public int? TotalQty { get; set; }

    public int? QtyPerBox { get; set; }

    public int? PieceQty { get; set; }

    public string? Remark { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual GoodsIssue GoodsIssue { get; set; } = null!;

    public virtual JobOrder? JobOrder { get; set; }
}
