using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class Staff
{
    public int Id { get; set; }

    public string StaffName { get; set; } = null!;

    public bool? IsActive { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? UpdatedBy { get; set; }
}
