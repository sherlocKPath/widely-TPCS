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

    public AuthService(IUnitOfWork unitOfWork, IConfiguration configuration)
    {
        _unitOfWork = unitOfWork;
        _configuration = configuration;
    }

    public async Task<LoginResponse?> LoginAsync(LoginRequest request)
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

        if (user.LoginAttemptCount >= 5)
            throw new UnauthorizedAccessException("บัญชีถูกล็อค กรุณาติดต่อผู้ดูแลระบบ");

        if (!VerifyPassword(request.Password, user.PasswordHash!, user.PasswordSalt!))
        {
            user.LoginAttemptCount = (user.LoginAttemptCount ?? 0) + 1;
            userRepo.Update(user);
            await _unitOfWork.SaveChangesAsync();
            throw new UnauthorizedAccessException("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
        }

        // Reset login attempts and update last login
        user.LoginAttemptCount = 0;
        user.LastLogin = DateTime.UtcNow;
        userRepo.Update(user);
        await _unitOfWork.SaveChangesAsync();

        var modules = await GetUserModulesAsync(user.AppRoleCode);
        var token = GenerateJwtToken(user);

        return new LoginResponse
        {
            Token = token,
            User = MapUserDto(user),
            Modules = modules
        };
    }

    public async Task<LoginResponse?> GetCurrentUserAsync(Guid userId)
    {
        var userRepo = _unitOfWork.Repository<AppUser>();
        var user = await userRepo.Query()
            .Include(u => u.AppRoleCodeNavigation)
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null || user.IsActive != true)
            return null;

        var modules = await GetUserModulesAsync(user.AppRoleCode);
        var token = GenerateJwtToken(user);

        return new LoginResponse
        {
            Token = token,
            User = MapUserDto(user),
            Modules = modules
        };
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

        // Auto-include parent modules that are missing from the role's accessible list.
        // This ensures child modules always nest correctly under their parent in the tree,
        // even when the parent itself has no AppRoleModule entry.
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

        // Sort at each level
        roots = roots.OrderBy(m => m.Sort).ToList();
        foreach (var root in roots)
        {
            root.Children = root.Children.OrderBy(c => c.Sort).ToList();
        }

        return roots;
    }

    private string GenerateJwtToken(AppUser user)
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
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var expirationMinutes = int.Parse(jwtConfig["ExpirationMinutes"] ?? "480");
        var token = new JwtSecurityToken(
            issuer: jwtConfig["Issuer"],
            audience: jwtConfig["Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(expirationMinutes),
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
}
