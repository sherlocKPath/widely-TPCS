using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Services;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DTOs.Common;

namespace TPCS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SeedController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IWebHostEnvironment _env;

    public SeedController(AppDbContext context, IWebHostEnvironment env)
    {
        _context = context;
        _env = env;
    }

    [HttpPost("admin")]
    public async Task<ActionResult<ApiResponse<string>>> SeedAdmin()
    {
        if (!_env.IsDevelopment())
            return NotFound();

        // 1. Seed role
        var role = await _context.AppRoles.FirstOrDefaultAsync(r => r.Code == "ADMIN");
        if (role == null)
        {
            role = new AppRole { Code = "ADMIN", Description = "System Administrator" };
            _context.AppRoles.Add(role);
            await _context.SaveChangesAsync();
        }

        // 2. Seed modules
        var existingModules = await _context.AppModules.Select(m => m.Code).ToListAsync();
        var modules = GetDefaultModules();
        foreach (var mod in modules)
        {
            if (!existingModules.Contains(mod.Code))
                _context.AppModules.Add(mod);
        }
        await _context.SaveChangesAsync();

        // 3. Seed role-module mappings (full access for ADMIN)
        var allModuleCodes = await _context.AppModules.Select(m => m.Code).ToListAsync();
        var existingMappings = await _context.AppRoleModules
            .Where(rm => rm.AppRoleCode == "ADMIN")
            .Select(rm => rm.AppModuleCode)
            .ToListAsync();

        foreach (var code in allModuleCodes)
        {
            if (!existingMappings.Contains(code))
            {
                _context.AppRoleModules.Add(new AppRoleModule
                {
                    AppRoleCode = "ADMIN",
                    AppModuleCode = code,
                    IsAccess = true,
                    IsCreate = true,
                    IsEdit = true,
                    IsView = true,
                    IsDelete = true,
                    UpdatedBy = "SEED",
                    UpdatedAt = DateTime.UtcNow
                });
            }
        }
        await _context.SaveChangesAsync();

        // 4. Seed admin user
        var adminUser = await _context.AppUsers.FirstOrDefaultAsync(u => u.Username == "admin");
        if (adminUser == null)
        {
            var (hash, salt) = AuthService.CreatePasswordHash("12345678");
            adminUser = new AppUser
            {
                Id = Guid.NewGuid(),
                Username = "admin",
                AppRoleCode = "ADMIN",
                PasswordHash = hash,
                PasswordSalt = salt,
                Title = "Mr.",
                Fname = "System",
                Lname = "Administrator",
                Email = "admin@thepvimol.com",
                Phone = "0800000000",
                IsActive = true,
                IsForceChangePwd = false,
                IsVerifyEmail = true,
                LoginAttemptCount = 0,
                CreatedBy = "SEED",
                CreatedAt = DateTime.UtcNow
            };
            _context.AppUsers.Add(adminUser);
            await _context.SaveChangesAsync();
        }

        // 5. Seed "widely" user with god mode (full ADMIN access)
        var widelyUser = await _context.AppUsers.FirstOrDefaultAsync(u => u.Username == "widely");
        if (widelyUser == null)
        {
            var (hash, salt) = AuthService.CreatePasswordHash("Widely123!");
            widelyUser = new AppUser
            {
                Id = Guid.NewGuid(),
                Username = "widely",
                AppRoleCode = "ADMIN",
                PasswordHash = hash,
                PasswordSalt = salt,
                Title = "Mr.",
                Fname = "Widely",
                Lname = "Admin",
                Email = "widely@thepvimol.com",
                Phone = "0800000001",
                IsActive = true,
                IsForceChangePwd = false,
                IsVerifyEmail = true,
                LoginAttemptCount = 0,
                CreatedBy = "SEED",
                CreatedAt = DateTime.UtcNow
            };
            _context.AppUsers.Add(widelyUser);
            await _context.SaveChangesAsync();
        }

        return Ok(ApiResponse<string>.Ok("Seed completed", "Admin + Widely users, roles, and modules seeded successfully"));
    }

    private static List<AppModule> GetDefaultModules()
    {
        return
        [
            // Main menu
            new() { Code = "DASHBOARD", ParentId = null, Title = "Dashboard", SubTitle = "Overview", ModuleType = "main", Path = "/", Icon = "GridIcon", Sort = 1 },

            new() { Code = "PRODUCTION", ParentId = null, Title = "Production", SubTitle = "Production Management", ModuleType = "main", Path = null, Icon = "BoxCubeIcon", Sort = 2 },
            new() { Code = "PROD_JOB_ORDER", ParentId = "PRODUCTION", Title = "Job Orders", SubTitle = null, ModuleType = "main", Path = "/production/job-orders", Icon = null, Sort = 1 },
            new() { Code = "PROD_MATERIAL", ParentId = "PRODUCTION", Title = "Materials List", SubTitle = null, ModuleType = "main", Path = "/production/materials", Icon = null, Sort = 2 },
            new() { Code = "PROD_MOLDING", ParentId = "PRODUCTION", Title = "Molding", SubTitle = null, ModuleType = "main", Path = "/production/molding", Icon = null, Sort = 3 },
            new() { Code = "PROD_WRITEOFF", ParentId = "PRODUCTION", Title = "Write-off", SubTitle = null, ModuleType = "main", Path = "/production/writeoff", Icon = null, Sort = 4 },
            new() { Code = "PROD_UNPACK", ParentId = "PRODUCTION", Title = "Unpack", SubTitle = null, ModuleType = "main", Path = "/production/unpack", Icon = null, Sort = 5 },

            new() { Code = "WAREHOUSE", ParentId = null, Title = "Warehouse", SubTitle = "Warehouse Management", ModuleType = "main", Path = "/warehouse", Icon = "BoxIcon", Sort = 3 },
            new() { Code = "REPORTS", ParentId = null, Title = "Reports", SubTitle = "Reports & Analytics", ModuleType = "main", Path = "/reports", Icon = "PageIcon", Sort = 4 },

            // Settings menu
            new() { Code = "PERMISSION", ParentId = null, Title = "Permission", SubTitle = "Access Control", ModuleType = "settings", Path = null, Icon = "LockIcon", Sort = 1 },
            new() { Code = "PERM_STAFF", ParentId = "PERMISSION", Title = "Staff", SubTitle = null, ModuleType = "settings", Path = "/permission/staff", Icon = null, Sort = 1 },
            new() { Code = "PERM_USERS", ParentId = "PERMISSION", Title = "Users", SubTitle = null, ModuleType = "settings", Path = "/permission/users", Icon = null, Sort = 2 },
            new() { Code = "PERM_ROLES", ParentId = "PERMISSION", Title = "Roles", SubTitle = null, ModuleType = "settings", Path = "/permission/roles", Icon = null, Sort = 3 },

            new() { Code = "MASTER_DATA", ParentId = null, Title = "Master Data", SubTitle = "System Configuration", ModuleType = "settings", Path = null, Icon = "TableIcon", Sort = 2 },
            new() { Code = "MD_MACHINES", ParentId = "MASTER_DATA", Title = "Machines", SubTitle = null, ModuleType = "settings", Path = "/master-data/machines", Icon = null, Sort = 1 },
            new() { Code = "MD_PACK_SIZE", ParentId = "MASTER_DATA", Title = "Item Pack Size", SubTitle = null, ModuleType = "settings", Path = "/master-data/pack-size", Icon = null, Sort = 2 },
            new() { Code = "MD_SHIFT", ParentId = "MASTER_DATA", Title = "Shift", SubTitle = null, ModuleType = "settings", Path = "/master-data/shift", Icon = null, Sort = 3 },
        ];
    }
}
