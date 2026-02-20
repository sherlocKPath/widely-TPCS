using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Staff;

namespace TPCS.Api.Business.Services
{
    public class StaffService : IStaffService
    {
        private readonly IUnitOfWork _unitOfWork;

        public StaffService(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        public async Task<List<StaffListDto>> GetAllStaffAsync(string? search)
        {
            var staffRepo = _unitOfWork.Repository<Staff>();
            IQueryable<Staff> query = staffRepo.Query();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(s =>
                    s.StaffName != null && s.StaffName.ToLower().Contains(term));
            }

            return await query
                .OrderBy(s => s.StaffName)
                .Select(s => new StaffListDto
                {
                    Id = s.Id,
                    StaffName = s.StaffName,
                    IsActive = s.IsActive ?? true,
                    CreatedAt = s.CreatedAt,
                })
                .ToListAsync();
        }

        public async Task<StaffListDto> CreateStaffAsync(CreateStaffRequest request)
        {
            var staffRepo = _unitOfWork.Repository<Staff>();

            var staff = new Staff
            {
                Id = Guid.NewGuid(),
                StaffName = request.StaffName.Trim(),
                IsActive = request.IsActive,
                CreatedAt = DateTime.UtcNow,
            };

            await staffRepo.AddAsync(staff);
            await _unitOfWork.SaveChangesAsync();

            return new StaffListDto
            {
                Id = staff.Id,
                StaffName = staff.StaffName,
                IsActive = staff.IsActive ?? true,
                CreatedAt = staff.CreatedAt,
            };
        }

        public async Task<StaffListDto> UpdateStaffAsync(Guid id, UpdateStaffRequest request)
        {
            var staffRepo = _unitOfWork.Repository<Staff>();
            var staff = await staffRepo.GetByIdAsync(id)
                ?? throw new KeyNotFoundException("ไม่พบข้อมูลพนักงาน");

            if (request.StaffName != null)
                staff.StaffName = request.StaffName.Trim();

            if (request.IsActive.HasValue)
                staff.IsActive = request.IsActive.Value;

            staff.UpdatedAt = DateTime.UtcNow;

            staffRepo.Update(staff);
            await _unitOfWork.SaveChangesAsync();

            return new StaffListDto
            {
                Id = staff.Id,
                StaffName = staff.StaffName,
                IsActive = staff.IsActive ?? true,
                CreatedAt = staff.CreatedAt,
            };
        }

        public async Task DeleteStaffAsync(Guid id)
        {
            var staffRepo = _unitOfWork.Repository<Staff>();
            var staff = await staffRepo.GetByIdAsync(id)
                ?? throw new KeyNotFoundException("ไม่พบข้อมูลพนักงาน");

            staffRepo.Delete(staff);
            await _unitOfWork.SaveChangesAsync();
        }
    }
}
