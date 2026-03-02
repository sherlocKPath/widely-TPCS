using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class Machine
{
    public int Id { get; set; }

    public string MachineCode { get; set; } = null!;

    public string? MachineName { get; set; }

    public string? MachineType { get; set; }

    public sbyte IsActive { get; set; }

    public string? Description { get; set; }

    public DateTime CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public virtual ICollection<CuttingItem> CuttingItems { get; set; } = new List<CuttingItem>();

    public virtual ICollection<ProductionOrder> ProductionOrders { get; set; } = new List<ProductionOrder>();
}
