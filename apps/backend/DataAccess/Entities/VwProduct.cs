using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class VwProduct
{
    public string ProductCode { get; set; } = null!;

    public string ProductName { get; set; } = null!;

    public string? ProductShortName { get; set; }

    public double? Width { get; set; }

    public double? Length { get; set; }

    public double? Height { get; set; }

    public double? Thickness { get; set; }

    public double? Weight { get; set; }

    public string? Color { get; set; }
}
