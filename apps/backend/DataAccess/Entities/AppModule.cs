using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class AppModule
{
    public string Code { get; set; } = null!;

    public string? ParentId { get; set; }

    public string? AuthCode { get; set; }

    public string? Title { get; set; }

    public string? SubTitle { get; set; }

    public string? ModuleType { get; set; }

    public string? Path { get; set; }

    public string? Icon { get; set; }

    public int? Sort { get; set; }

    public virtual ICollection<AppRoleModule> AppRoleModules { get; set; } = new List<AppRoleModule>();
}
