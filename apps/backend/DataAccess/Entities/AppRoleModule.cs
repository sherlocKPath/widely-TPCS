using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class AppRoleModule
{
    public string AppRoleCode { get; set; } = null!;

    public string AppModuleCode { get; set; } = null!;

    public bool? IsAccess { get; set; }

    public bool? IsCreate { get; set; }

    public bool? IsEdit { get; set; }

    public bool? IsView { get; set; }

    public bool? IsDelete { get; set; }

    public string? UpdatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public virtual AppModule AppModuleCodeNavigation { get; set; } = null!;

    public virtual AppRole AppRoleCodeNavigation { get; set; } = null!;
}
