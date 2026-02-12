using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class AppRole
{
    public string Code { get; set; } = null!;

    public string? Description { get; set; }

    public virtual ICollection<AppRoleModule> AppRoleModules { get; set; } = new List<AppRoleModule>();

    public virtual ICollection<AppUser> AppUsers { get; set; } = new List<AppUser>();
}
