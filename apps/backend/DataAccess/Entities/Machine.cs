using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class Machine
{
    public string MachineCode { get; set; } = null!;

    public string? MachineName { get; set; }

    public virtual ICollection<ProductionOrder> ProductionOrders { get; set; } = new List<ProductionOrder>();
}
