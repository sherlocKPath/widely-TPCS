using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Auth;

namespace TPCS.Api.Business.Services;

public class AuthService : IAuthService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IConfiguration _configuration;
    private static readonly TimeSpan SessionTimeout = TimeSpan.FromMinutes(10);

    public AuthService(IUnitOfWork unitOfWork, IConfiguration configuration)
    {
        _unitOfWork = unitOfWork;
        _configuration = configuration;
    }

    public async Task<LoginResponse?> LoginAsync(LoginRequest request, string? ipAddress = null, string? userAgent = null)
    {
        var userRepo = _unitOfWork.Repository<AppUser>();
        var input = request.UsernameOrEmail.Trim();

        var user = await userRepo.Query()
            .Include(u => u.AppRoleCodeNavigation)
            .FirstOrDefaultAsync(u =>
                u.Username != null && u.Username.ToLower() == input.ToLower() ||
                u.Email != null && u.Email.ToLower() == input.ToLower());

        if (user == null)
            throw new UnauthorizedAccessException("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");

        if (user.IsActive != true)
            throw new UnauthorizedAccessException("บัญชีนี้ถูกระงับการใช้งาน");

        // DISABLED (issue/20260602): ปิดการเช็คจำนวนครั้งที่ login ผิด (lockout)
        // คง code ไว้เผื่อเปิดใช้งานกลับ
        // if (user.LoginAttemptCount >= 5)
        //     throw new UnauthorizedAccessException("บัญชีถูกล็อค กรุณาติดต่อผู้ดูแลระบบ");

        if (!VerifyPassword(request.Password, user.PasswordHash!, user.PasswordSalt!))
        {
            // DISABLED (issue/20260602): ไม่นับจำนวนครั้งที่ login ผิด — คง code ไว้เผื่อเปิดกลับ
            // user.LoginAttemptCount = (user.LoginAttemptCount ?? 0) + 1;
            // userRepo.Update(user);
            // await _unitOfWork.SaveChangesAsync();
            throw new UnauthorizedAccessException("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
        }

        // Check for active session
        var sessionRepo = _unitOfWork.Repository<AppUserSession>();
        var cutoff = DateTime.Now.Subtract(SessionTimeout);
        var activeSession = await sessionRepo.Query()
            .Where(s => s.UserId == user.Id && s.IsActive == true && s.LastActivityAt > cutoff)
            .FirstOrDefaultAsync();

        if (activeSession != null && !request.ForceLogin)
        {
            // Return session conflict — no token issued
            return new LoginResponse
            {
                HasActiveSession = true,
                ActiveSession = new ActiveSessionDto
                {
                    DeviceInfo = activeSession.DeviceInfo,
                    IpAddress = activeSession.IpAddress,
                    CreatedAt = activeSession.CreatedAt,
                    LastActivityAt = activeSession.LastActivityAt
                }
            };
        }

        // Invalidate all existing sessions for this user
        var existingSessions = await sessionRepo.Query()
            .Where(s => s.UserId == user.Id && s.IsActive == true)
            .ToListAsync();
        foreach (var session in existingSessions)
        {
            session.IsActive = false;
            sessionRepo.Update(session);
        }

        // Reset login attempts and update last login
        user.LoginAttemptCount = 0;
        user.LastLogin = DateTime.Now;
        userRepo.Update(user);

        // Generate token with JTI
        var jti = Guid.NewGuid().ToString();
        var token = GenerateJwtToken(user, jti);

        // Create new session
        var newSession = new AppUserSession
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Jti = jti,
            DeviceInfo = ParseUserAgent(userAgent),
            IpAddress = ipAddress,
            IsActive = true,
            CreatedAt = DateTime.Now,
            LastActivityAt = DateTime.Now
        };
        await sessionRepo.AddAsync(newSession);
        await _unitOfWork.SaveChangesAsync();

        var modules = await GetUserModulesAsync(user.AppRoleCode);

        return new LoginResponse
        {
            Token = token,
            User = MapUserDto(user),
            Modules = modules
        };
    }

    public async Task<LoginResponse?> GetCurrentUserAsync(Guid userId, string jti)
    {
        var userRepo = _unitOfWork.Repository<AppUser>();
        var user = await userRepo.Query()
            .Include(u => u.AppRoleCodeNavigation)
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null || user.IsActive != true)
            return null;

        var modules = await GetUserModulesAsync(user.AppRoleCode);
        // Reuse existing JTI — don't create new token/session
        var token = GenerateJwtToken(user, jti);

        return new LoginResponse
        {
            Token = token,
            User = MapUserDto(user),
            Modules = modules
        };
    }

    public async Task LogoutAsync(Guid userId, string jti)
    {
        var sessionRepo = _unitOfWork.Repository<AppUserSession>();
        var session = await sessionRepo.Query()
            .FirstOrDefaultAsync(s => s.UserId == userId && s.Jti == jti && s.IsActive == true);

        if (session != null)
        {
            session.IsActive = false;
            sessionRepo.Update(session);
            await _unitOfWork.SaveChangesAsync();
        }
    }

    public async Task HeartbeatAsync(string jti)
    {
        var sessionRepo = _unitOfWork.Repository<AppUserSession>();
        var session = await sessionRepo.Query()
            .FirstOrDefaultAsync(s => s.Jti == jti && s.IsActive == true);

        if (session != null)
        {
            session.LastActivityAt = DateTime.Now;
            sessionRepo.Update(session);
            await _unitOfWork.SaveChangesAsync();
        }
    }

    private async Task<List<ModuleDto>> GetUserModulesAsync(string roleCode)
    {
        var roleModuleRepo = _unitOfWork.Repository<AppRoleModule>();
        var moduleRepo     = _unitOfWork.Repository<AppModule>();

        var roleModules = await roleModuleRepo.Query()
            .Include(rm => rm.AppModuleCodeNavigation)
            .Where(rm => rm.AppRoleCode == roleCode && rm.IsAccess == true)
            .ToListAsync();

        var moduleDtos = roleModules.Select(rm => new ModuleDto
        {
            Code = rm.AppModuleCode,
            ParentId = rm.AppModuleCodeNavigation.ParentId,
            Title = rm.AppModuleCodeNavigation.Title,
            SubTitle = rm.AppModuleCodeNavigation.SubTitle,
            ModuleType = rm.AppModuleCodeNavigation.ModuleType,
            Path = rm.AppModuleCodeNavigation.Path,
            Icon = rm.AppModuleCodeNavigation.Icon,
            Sort = rm.AppModuleCodeNavigation.Sort,
            Permissions = new ModulePermissions
            {
                IsAccess = rm.IsAccess ?? false,
                IsCreate = rm.IsCreate ?? false,
                IsEdit = rm.IsEdit ?? false,
                IsView = rm.IsView ?? false,
                IsDelete = rm.IsDelete ?? false
            }
        }).ToList();

        var knownCodes = moduleDtos.Select(m => m.Code).ToHashSet();
        var missingParentCodes = moduleDtos
            .Where(m => !string.IsNullOrEmpty(m.ParentId) && !knownCodes.Contains(m.ParentId!))
            .Select(m => m.ParentId!)
            .Distinct()
            .ToList();

        if (missingParentCodes.Count > 0)
        {
            var parentModules = await moduleRepo.Query()
                .Where(m => missingParentCodes.Contains(m.Code))
                .ToListAsync();

            foreach (var parent in parentModules)
            {
                moduleDtos.Add(new ModuleDto
                {
                    Code       = parent.Code,
                    ParentId   = parent.ParentId,
                    Title      = parent.Title,
                    SubTitle   = parent.SubTitle,
                    ModuleType = parent.ModuleType,
                    Path       = parent.Path,
                    Icon       = parent.Icon,
                    Sort       = parent.Sort,
                    Permissions = new ModulePermissions()
                });
            }
        }

        return BuildModuleTree(moduleDtos);
    }

    private static List<ModuleDto> BuildModuleTree(List<ModuleDto> flatModules)
    {
        var lookup = flatModules.ToDictionary(m => m.Code);
        var roots = new List<ModuleDto>();

        foreach (var module in flatModules)
        {
            if (string.IsNullOrEmpty(module.ParentId) || !lookup.ContainsKey(module.ParentId))
            {
                roots.Add(module);
            }
            else
            {
                lookup[module.ParentId].Children.Add(module);
            }
        }

        roots = roots.OrderBy(m => m.Sort).ToList();
        foreach (var root in roots)
        {
            root.Children = root.Children.OrderBy(c => c.Sort).ToList();
        }

        return roots;
    }

    private string GenerateJwtToken(AppUser user, string jti)
    {
        var jwtConfig = _configuration.GetSection("Jwt");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtConfig["SecretKey"]!));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim("username", user.Username ?? ""),
            new Claim(ClaimTypes.Role, user.AppRoleCode),
            new Claim(ClaimTypes.Email, user.Email ?? ""),
            new Claim(JwtRegisteredClaimNames.Jti, jti)
        };

        var expirationMinutes = int.Parse(jwtConfig["ExpirationMinutes"] ?? "480");
        var token = new JwtSecurityToken(
            issuer: jwtConfig["Issuer"],
            audience: jwtConfig["Audience"],
            claims: claims,
            expires: DateTime.Now.AddMinutes(expirationMinutes),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private static UserDto MapUserDto(AppUser user)
    {
        return new UserDto
        {
            Id = user.Id,
            Username = user.Username,
            Title = user.Title,
            Fname = user.Fname,
            Lname = user.Lname,
            Email = user.Email,
            RoleCode = user.AppRoleCode,
            RoleDescription = user.AppRoleCodeNavigation?.Description
        };
    }

    private static bool VerifyPassword(string password, byte[] storedHash, byte[] storedSalt)
    {
        using var hmac = new HMACSHA512(storedSalt);
        var computedHash = hmac.ComputeHash(Encoding.UTF8.GetBytes(password));
        return computedHash.SequenceEqual(storedHash);
    }

    public static (byte[] hash, byte[] salt) CreatePasswordHash(string password)
    {
        using var hmac = new HMACSHA512();
        var salt = hmac.Key;
        var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(password));
        return (hash, salt);
    }

    private static string? ParseUserAgent(string? userAgent)
    {
        if (string.IsNullOrEmpty(userAgent))
            return null;

        var browser = "Unknown Browser";
        var os = "Unknown OS";

        // Detect browser (order matters — check specific ones first)
        if (userAgent.Contains("Edg/"))
            browser = "Microsoft Edge";
        else if (userAgent.Contains("OPR/") || userAgent.Contains("Opera"))
            browser = "Opera";
        else if (userAgent.Contains("Chrome/") && !userAgent.Contains("Chromium"))
            browser = "Google Chrome";
        else if (userAgent.Contains("Firefox/"))
            browser = "Firefox";
        else if (userAgent.Contains("Safari/") && !userAgent.Contains("Chrome"))
            browser = "Safari";

        // Detect OS
        if (userAgent.Contains("Windows"))
            os = "Windows";
        else if (userAgent.Contains("Macintosh") || userAgent.Contains("Mac OS"))
            os = "macOS";
        else if (userAgent.Contains("Android"))
            os = "Android";
        else if (userAgent.Contains("iPhone") || userAgent.Contains("iPad"))
            os = "iOS";
        else if (userAgent.Contains("Linux"))
            os = "Linux";

        return $"{browser} / {os}";
    }
}
