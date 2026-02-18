using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace TPCS.Api.DataAccess.Entities;

[Table("goods_receipt_item")]
public class GoodsReceiptItem
{
    [Key]
    [Column("id")]
    public required Guid Id { get; set; }

    [Column("goods_receipt_id")]
    public required Guid GoodsReceiptId { get; set; }

    [Column("product_code")]
    public required string ProductCode { get; set; }

    [Column("job_no")]
    public required string JobNo { get; set; }

    [Column("location")]
    public string? Location { get; set; }

    [Column("total_qty")]
    public int? TotalQty { get; set; }

    [Column("qty_per_box")]
    public int? QtyPerBox { get; set; }

    [Column("piece_qty")]
    public int? PieceQty { get; set; }

    [Column("created_at")]
    public DateTime? CreatedAt { get; set; }

    [Column("updated_at")]
    public DateTime? UpdatedAt { get; set; }

    // Navigation property
    [ForeignKey("GoodsReceiptId")]
    public virtual GoodsReceipt? GoodsReceipt { get; set; }

    // Navigation property for Slots
    public virtual ICollection<GoodsReceiptSlot> Slots { get; set; } = new List<GoodsReceiptSlot>();
}