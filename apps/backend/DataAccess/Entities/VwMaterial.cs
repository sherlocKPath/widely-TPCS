using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class VwMaterial
{
    public string MatCode { get; set; } = null!;

    public string MatName { get; set; } = null!;

    public decimal? Width { get; set; }

    public decimal? Length { get; set; }

    public decimal? Height { get; set; }

    public decimal? Thickness { get; set; }

    public string? Color { get; set; }

    public string? FilmCode { get; set; }
}
