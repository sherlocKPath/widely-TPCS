using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DTOs.Shift;

namespace TPCS.Api.Business.Services
{
    public class ShiftService : IShiftService
    {
        private readonly AppDbContext _db;

        public ShiftService(AppDbContext db)
        {
            _db = db;
        }

        // Project Hour/Minute as int to avoid TimeOnly materialization bug with Pomelo MySQL
        private static string FormatTime(int hour, int minute) =>
            $"{hour:D2}:{minute:D2}";

        public async Task<List<ShiftListDto>> GetAllAsync(string? search)
        {
            var query = _db.Shifts.AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(s =>
                    s.Name.ToLower().Contains(term) ||
                    (s.Description != null && s.Description.ToLower().Contains(term)));
            }

            var raw = await query
                .OrderBy(s => s.Name)
                .Select(s => new
                {
                    s.Id,
                    s.Name,
                    StartH = s.StartTime.Hour,
                    StartM = s.StartTime.Minute,
                    EndH = s.EndTime.Hour,
                    EndM = s.EndTime.Minute,
                    s.IsActive,
                    s.Description,
                })
                .ToListAsync();

            return raw.Select(s => new ShiftListDto
            {
                Id = s.Id,
                Name = s.Name,
                StartTime = FormatTime(s.StartH, s.StartM),
                EndTime = FormatTime(s.EndH, s.EndM),
                IsActive = s.IsActive ?? true,
                Description = s.Description,
            }).ToList();
        }

        public async Task<ShiftListDto> CreateAsync(CreateShiftRequest request)
        {
            var name = request.Name.Trim();

            var duplicate = await _db.Shifts
                .AnyAsync(s => s.Name.ToLower() == name.ToLower());
            if (duplicate)
                throw new InvalidOperationException("ชื่อกะนี้มีอยู่ในระบบแล้ว");

            var entity = new Shift
            {
                Name = name,
                StartTime = TimeOnly.ParseExact(request.StartTime, "HH:mm"),
                EndTime = TimeOnly.ParseExact(request.EndTime, "HH:mm"),
                IsActive = request.IsActive,
                Description = request.Description?.Trim(),
                CreatedAt = DateTime.Now,
                UpdatedAt = DateTime.Now,
            };

            _db.Shifts.Add(entity);
            await _db.SaveChangesAsync();

            return new ShiftListDto
            {
                Id = entity.Id,
                Name = entity.Name,
                StartTime = entity.StartTime.ToString("HH:mm"),
                EndTime = entity.EndTime.ToString("HH:mm"),
                IsActive = entity.IsActive ?? true,
                Description = entity.Description,
            };
        }

        public async Task<ShiftListDto> UpdateAsync(int id, UpdateShiftRequest request)
        {
            var exists = await _db.Shifts.AnyAsync(s => s.Id == id);
            if (!exists)
                throw new KeyNotFoundException("ไม่พบข้อมูลกะผลิต");

            if (request.Name != null)
            {
                var name = request.Name.Trim();
                var dup = await _db.Shifts
                    .AnyAsync(s => s.Name.ToLower() == name.ToLower() && s.Id != id);
                if (dup)
                    throw new InvalidOperationException("ชื่อกะนี้มีอยู่ในระบบแล้ว");
            }

            // Get current values via projection to avoid TimeOnly materialization
            var cur = await _db.Shifts
                .Where(s => s.Id == id)
                .Select(s => new
                {
                    s.Name,
                    StartH = s.StartTime.Hour,
                    StartM = s.StartTime.Minute,
                    EndH = s.EndTime.Hour,
                    EndM = s.EndTime.Minute,
                    s.IsActive,
                    s.Description,
                })
                .FirstAsync();

            var newName = request.Name?.Trim() ?? cur.Name;
            var newStart = request.StartTime != null
                ? TimeOnly.ParseExact(request.StartTime, "HH:mm")
                : new TimeOnly(cur.StartH, cur.StartM);
            var newEnd = request.EndTime != null
                ? TimeOnly.ParseExact(request.EndTime, "HH:mm")
                : new TimeOnly(cur.EndH, cur.EndM);
            var newIsActive = request.IsActive ?? cur.IsActive ?? true;
            var newDesc = request.Description?.Trim() ?? cur.Description;

            await _db.Shifts
                .Where(s => s.Id == id)
                .ExecuteUpdateAsync(set => set
                    .SetProperty(s => s.Name, newName)
                    .SetProperty(s => s.StartTime, newStart)
                    .SetProperty(s => s.EndTime, newEnd)
                    .SetProperty(s => s.IsActive, newIsActive)
                    .SetProperty(s => s.Description, newDesc));

            return new ShiftListDto
            {
                Id = id,
                Name = newName,
                StartTime = newStart.ToString("HH:mm"),
                EndTime = newEnd.ToString("HH:mm"),
                IsActive = newIsActive,
                Description = newDesc,
            };
        }

        public async Task DeleteAsync(int id)
        {
            var deleted = await _db.Shifts
                .Where(s => s.Id == id)
                .ExecuteDeleteAsync();

            if (deleted == 0)
                throw new KeyNotFoundException("ไม่พบข้อมูลกะผลิต");
        }
    }
}
