using System;
using System.Collections.Generic;

namespace TPCS.Api.DataAccess.Entities;

public partial class AppUser
{
    public Guid Id { get; set; }

    public string? Username { get; set; }

    public string AppRoleCode { get; set; } = null!;

    public byte[]? PasswordHash { get; set; }

    public byte[]? PasswordSalt { get; set; }

    public string? Title { get; set; }

    public string? Fname { get; set; }

    public string? Lname { get; set; }

    public string? Email { get; set; }

    public string? Phone { get; set; }

    public bool? IsForceChangePwd { get; set; }

    public bool? IsVerifyEmail { get; set; }

    public int? LoginAttemptCount { get; set; }

    public DateTime? LastLogin { get; set; }

    public DateTime? LastChangePwd { get; set; }

    public DateTime? PwdExpireAt { get; set; }

    public bool? IsActive { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? UpdatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public virtual AppRole AppRoleCodeNavigation { get; set; } = null!;

    public virtual ICollection<AppUserSession> AppUserSessions { get; set; } = new List<AppUserSession>();
}
