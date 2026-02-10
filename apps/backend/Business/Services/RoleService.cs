using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Auth;
using TPCS.Api.DTOs.Role;

namespace TPCS.Api.Business.Services;

public class RoleService : IRoleService
{
    private readonly IUnitOfWork _unitOfWork;

    public RoleService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<List<RoleListDto>> GetAllRolesAsync(string? search)
    {
        var roleRepo = _unitOfWork.Repository<AppRole>();
        IQueryable<AppRole> query = roleRepo.Query()
            .Include(r => r.AppUsers);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(r =>
                r.Code.ToLower().Contains(term) ||
                (r.Description != null && r.Description.ToLower().Contains(term)));
        }

        return await query
            .OrderBy(r => r.Code)
            .Select(r => new RoleListDto
            {
                Code = r.Code,
                Description = r.Description,
                UserCount = r.AppUsers.Count
            })
            .ToListAsync();
    }

    public async Task<RoleListDto> CreateRoleAsync(CreateRoleRequest request)
    {
        var roleRepo = _unitOfWork.Repository<AppRole>();
        var code = request.Code.Trim().ToUpper();

        var existing = await roleRepo.FirstOrDefaultAsync(r => r.Code == code);
        if (existing != null)
            throw new InvalidOperationException($"Role '{code}' already exists.");

        var role = new AppRole
        {
            Code = code,
            Description = request.Description
        };

        await roleRepo.AddAsync(role);
        await _unitOfWork.SaveChangesAsync();

        return new RoleListDto
        {
            Code = role.Code,
            Description = role.Description,
            UserCount = 0
        };
    }

    public async Task UpdateRoleAsync(string code, UpdateRoleRequest request)
    {
        var roleRepo = _unitOfWork.Repository<AppRole>();
        var role = await roleRepo.FirstOrDefaultAsync(r => r.Code == code);
        if (role == null)
            throw new KeyNotFoundException($"Role '{code}' not found.");

        role.Description = request.Description;
        roleRepo.Update(role);
        await _unitOfWork.SaveChangesAsync();
    }

    public async Task DeleteRoleAsync(string code)
    {
        var roleRepo = _unitOfWork.Repository<AppRole>();
        var role = await roleRepo.Query()
            .Include(r => r.AppUsers)
            .FirstOrDefaultAsync(r => r.Code == code);

        if (role == null)
            throw new KeyNotFoundException($"Role '{code}' not found.");

        if (role.AppUsers.Count > 0)
            throw new InvalidOperationException(
                $"Cannot delete role '{code}' — {role.AppUsers.Count} user(s) are currently assigned to this role.");

        // Delete associated role modules first
        var roleModuleRepo = _unitOfWork.Repository<AppRoleModule>();
        var roleModules = await roleModuleRepo.FindAsync(rm => rm.AppRoleCode == code);
        foreach (var rm in roleModules)
            roleModuleRepo.Delete(rm);

        roleRepo.Delete(role);
        await _unitOfWork.SaveChangesAsync();
    }

    public async Task<RolePermissionDto> GetRolePermissionsAsync(string roleCode)
    {
        var roleModuleRepo = _unitOfWork.Repository<AppRoleModule>();
        var roleModules = await roleModuleRepo.Query()
            .Where(rm => rm.AppRoleCode == roleCode)
            .ToListAsync();

        return new RolePermissionDto
        {
            RoleCode = roleCode,
            Modules = roleModules.Select(rm => new ModulePermissionDto
            {
                ModuleCode = rm.AppModuleCode,
                IsAccess = rm.IsAccess ?? false,
                IsCreate = rm.IsCreate ?? false,
                IsEdit = rm.IsEdit ?? false,
                IsView = rm.IsView ?? false,
                IsDelete = rm.IsDelete ?? false
            }).ToList()
        };
    }

    public async Task SaveRolePermissionsAsync(string roleCode, List<ModulePermissionDto> modules)
    {
        var roleRepo = _unitOfWork.Repository<AppRole>();
        var role = await roleRepo.FirstOrDefaultAsync(r => r.Code == roleCode);
        if (role == null)
            throw new KeyNotFoundException($"Role '{roleCode}' not found.");

        var roleModuleRepo = _unitOfWork.Repository<AppRoleModule>();

        // Delete existing permissions
        var existing = await roleModuleRepo.FindAsync(rm => rm.AppRoleCode == roleCode);
        foreach (var rm in existing)
            roleModuleRepo.Delete(rm);

        // Insert new permissions
        foreach (var m in modules)
        {
            await roleModuleRepo.AddAsync(new AppRoleModule
            {
                AppRoleCode = roleCode,
                AppModuleCode = m.ModuleCode,
                IsAccess = m.IsAccess,
                IsCreate = m.IsCreate,
                IsEdit = m.IsEdit,
                IsView = m.IsView,
                IsDelete = m.IsDelete,
                UpdatedAt = DateTime.UtcNow
            });
        }

        await _unitOfWork.SaveChangesAsync();
    }

    public async Task<List<ModuleDto>> GetAllModulesAsync()
    {
        var moduleRepo = _unitOfWork.Repository<AppModule>();
        var modules = await moduleRepo.Query()
            .OrderBy(m => m.Sort)
            .ToListAsync();

        return modules.Select(m => new ModuleDto
        {
            Code = m.Code,
            ParentId = m.ParentId,
            Title = m.Title,
            SubTitle = m.SubTitle,
            ModuleType = m.ModuleType,
            Path = m.Path,
            Icon = m.Icon,
            Sort = m.Sort
        }).ToList();
    }
}
