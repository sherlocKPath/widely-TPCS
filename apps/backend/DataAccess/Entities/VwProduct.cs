using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class VwProduct
{
    public string ProductCode { get; set; } = null!;

    public string ProductName { get; set; } = null!;

    public string? ProductShortName { get; set; }
}
