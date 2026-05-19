using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class AppUserSession
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public string Jti { get; set; } = null!;

    public string? DeviceInfo { get; set; }

    public string? IpAddress { get; set; }

    public bool? IsActive { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime LastActivityAt { get; set; }

    public virtual AppUser User { get; set; } = null!;
}
