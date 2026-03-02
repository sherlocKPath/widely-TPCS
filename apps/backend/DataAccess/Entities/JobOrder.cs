using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class JobOrder
{
    public Guid Id { get; set; }

    public string JobNo { get; set; } = null!;

    public uint? JobId { get; set; }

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

    public virtual ICollection<CuttingItem> CuttingItems { get; set; } = new List<CuttingItem>();

    public virtual ICollection<DemoldItem> DemoldItems { get; set; } = new List<DemoldItem>();

    public virtual ICollection<GoodsReceiptItem> GoodsReceiptItems { get; set; } = new List<GoodsReceiptItem>();

    public virtual JobStatus JobStatusNavigation { get; set; } = null!;

    public virtual ICollection<MaterialRequisition> MaterialRequisitions { get; set; } = new List<MaterialRequisition>();

    public virtual ICollection<ProductionOrder> ProductionOrders { get; set; } = new List<ProductionOrder>();
}
