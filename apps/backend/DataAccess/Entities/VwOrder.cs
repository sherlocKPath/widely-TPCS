using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class VwOrder
{
    public int Id { get; set; }

    public string JobNo { get; set; } = null!;

    public DateTime? OrderDate { get; set; }

    public double? OrderQty { get; set; }

    public string ProductCode { get; set; } = null!;

    public string? FinishFlag { get; set; }

    public string? ConfirmFlag { get; set; }

    public string? MaterialCode { get; set; }

    public double? MatRollLenght { get; set; }

    public double? MatRollQty { get; set; }

    public string? MolCode { get; set; }

    public double? MolLenght { get; set; }

    public double? MolPiece { get; set; }

    public double? FrameLength { get; set; }

    public double? FinVacQty { get; set; }

    public double? FinCutQty { get; set; }

    public double? FinKaeQty { get; set; }
}
