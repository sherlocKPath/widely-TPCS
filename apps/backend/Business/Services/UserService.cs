using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.User;

namespace TPCS.Api.Business.Services;

public class UserService : IUserService
{
    private readonly IUnitOfWork _unitOfWork;

    public UserService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<List<UserListDto>> GetAllUsersAsync(string? search)
    {
        var userRepo = _unitOfWork.Repository<AppUser>();
        IQueryable<AppUser> query = userRepo.Query()
            .Include(u => u.AppRoleCodeNavigation);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(u =>
                (u.Username != null && u.Username.ToLower().Contains(term)) ||
                (u.Fname != null && u.Fname.ToLower().Contains(term)) ||
                (u.Lname != null && u.Lname.ToLower().Contains(term)) ||
                (u.Email != null && u.Email.ToLower().Contains(term)));
        }

        return await query
            .OrderBy(u => u.Username)
            .Select(u => new UserListDto
            {
                Id = u.Id,
                Username = u.Username,
                RoleCode = u.AppRoleCode,
                RoleDescription = u.AppRoleCodeNavigation.Description,
                Fname = u.Fname,
                Lname = u.Lname,
                Email = u.Email,
                IsActive = u.IsActive ?? false,
                LoginAttemptCount = u.LoginAttemptCount ?? 0
            })
            .ToListAsync();
    }

    public async Task<UserDetailDto> GetUserByIdAsync(Guid id)
    {
        var userRepo = _unitOfWork.Repository<AppUser>();
        var user = await userRepo.Query()
            .Include(u => u.AppRoleCodeNavigation)
            .FirstOrDefaultAsync(u => u.Id == id);

        if (user == null)
            throw new KeyNotFoundException($"User not found.");

        return new UserDetailDto
        {
            Id = user.Id,
            Username = user.Username,
            RoleCode = user.AppRoleCode,
            RoleDescription = user.AppRoleCodeNavigation.Description,
            Fname = user.Fname,
            Lname = user.Lname,
            Email = user.Email,
            Phone = user.Phone,
            IsActive = user.IsActive ?? false,
            LoginAttemptCount = user.LoginAttemptCount ?? 0,
            LastLogin = user.LastLogin,
            CreatedAt = user.CreatedAt
        };
    }

    public async Task<UserListDto> CreateUserAsync(CreateUserRequest request)
    {
        var userRepo = _unitOfWork.Repository<AppUser>();

        var username = request.Username.Trim();
        var existing = await userRepo.FirstOrDefaultAsync(u =>
            u.Username != null && u.Username.ToLower() == username.ToLower());
        if (existing != null)
            throw new InvalidOperationException($"Username '{username}' already exists.");

        var (hash, salt) = AuthService.CreatePasswordHash(request.Password);

        var user = new AppUser
        {
            Id = Guid.NewGuid(),
            Username = username,
            PasswordHash = hash,
            PasswordSalt = salt,
            AppRoleCode = request.RoleCode,
            Fname = request.Fname,
            Lname = request.Lname,
            Email = request.Email,
            IsActive = request.IsActive,
            IsForceChangePwd = true,
            LoginAttemptCount = 0,
            CreatedAt = DateTime.UtcNow,
            LastChangePwd = DateTime.UtcNow
        };

        await userRepo.AddAsync(user);
        await _unitOfWork.SaveChangesAsync();

        // Reload with role navigation
        var roleRepo = _unitOfWork.Repository<AppRole>();
        var role = await roleRepo.FirstOrDefaultAsync(r => r.Code == user.AppRoleCode);

        return new UserListDto
        {
            Id = user.Id,
            Username = user.Username,
            RoleCode = user.AppRoleCode,
            RoleDescription = role?.Description,
            Fname = user.Fname,
            Lname = user.Lname,
            Email = user.Email,
            IsActive = user.IsActive ?? false,
            LoginAttemptCount = user.LoginAttemptCount ?? 0
        };
    }

    public async Task UpdateUserAsync(Guid id, UpdateUserRequest request)
    {
        var userRepo = _unitOfWork.Repository<AppUser>();
        var user = await userRepo.GetByIdAsync(id);
        if (user == null)
            throw new KeyNotFoundException("User not found.");

        if (request.Fname != null) user.Fname = request.Fname;
        if (request.Lname != null) user.Lname = request.Lname;
        if (request.Email != null) user.Email = request.Email;
        if (request.Phone != null) user.Phone = request.Phone;
        if (request.RoleCode != null) user.AppRoleCode = request.RoleCode;
        if (request.IsActive.HasValue) user.IsActive = request.IsActive.Value;

        user.UpdatedAt = DateTime.UtcNow;
        userRepo.Update(user);
        await _unitOfWork.SaveChangesAsync();
    }

    public async Task DeleteUserAsync(Guid id, Guid currentUserId)
    {
        if (id == currentUserId)
            throw new InvalidOperationException("Cannot delete your own account.");

        var userRepo = _unitOfWork.Repository<AppUser>();
        var user = await userRepo.GetByIdAsync(id);
        if (user == null)
            throw new KeyNotFoundException("User not found.");

        userRepo.Delete(user);
        await _unitOfWork.SaveChangesAsync();
    }

    public async Task ChangePasswordAsync(Guid id, ChangePasswordRequest request)
    {
        var userRepo = _unitOfWork.Repository<AppUser>();
        var user = await userRepo.GetByIdAsync(id);
        if (user == null)
            throw new KeyNotFoundException("User not found.");

        var (hash, salt) = AuthService.CreatePasswordHash(request.NewPassword);
        user.PasswordHash = hash;
        user.PasswordSalt = salt;
        user.LastChangePwd = DateTime.UtcNow;
        user.IsForceChangePwd = false;
        user.UpdatedAt = DateTime.UtcNow;

        userRepo.Update(user);
        await _unitOfWork.SaveChangesAsync();
    }

    public async Task ResetLoginAttemptsAsync(Guid id)
    {
        var userRepo = _unitOfWork.Repository<AppUser>();
        var user = await userRepo.GetByIdAsync(id);
        if (user == null)
            throw new KeyNotFoundException("User not found.");

        user.LoginAttemptCount = 0;
        user.UpdatedAt = DateTime.UtcNow;

        userRepo.Update(user);
        await _unitOfWork.SaveChangesAsync();
    }
}
