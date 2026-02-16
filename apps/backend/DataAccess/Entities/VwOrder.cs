using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class VwOrder
{
    public string JobNo { get; set; } = null!;

    public DateOnly OrderDate { get; set; }

    public decimal OrderQty { get; set; }

    public string ProductCode { get; set; } = null!;

    public string MaterialCode { get; set; } = null!;
}
