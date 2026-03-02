using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Machines;

namespace TPCS.Api.Business.Services
{
    public class MachinesService : IMachinesService
    {
        private readonly IUnitOfWork _unitOfWork;

        public MachinesService(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        private static readonly List<MachineTypeOption> _machineTypes =
        [
            new() { Value = "VAC", Label = "VAC" },
            new() { Value = "CUT", Label = "CUT" },
        ];

        public List<MachineTypeOption> GetMachineTypes() => _machineTypes;

        public async Task<List<MachineListDto>> GetAllMachinesAsync(string? search)
        {
            var machineRepo = _unitOfWork.Repository<Machine>();
            IQueryable<Machine> query = machineRepo.Query();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(m =>
                    m.MachineCode.ToLower().Contains(term) ||
                    (m.MachineName != null && m.MachineName.ToLower().Contains(term)) ||
                    (m.MachineType != null && m.MachineType.ToLower().Contains(term)));
            }

            return await query
                .OrderBy(m => m.MachineCode)
                .Select(m => new MachineListDto
                {
                    Id = m.Id,
                    MachineCode = m.MachineCode,
                    MachineName = m.MachineName,
                    MachineType = m.MachineType,
                    IsActive = m.IsActive == 1,
                    Description = m.Description,
                })
                .ToListAsync();
        }

        public async Task<MachineListDto> CreateMachineAsync(CreateMachineRequest request)
        {
            var machineRepo = _unitOfWork.Repository<Machine>();

            var code = request.MachineCode.Trim().ToUpper();
            var existing = await machineRepo.FirstOrDefaultAsync(m => m.MachineCode == code);
            if (existing != null)
                throw new InvalidOperationException("รหัสเครื่องจักรนี้มีอยู่ในระบบแล้ว");

            var machine = new Machine
            {
                MachineCode = code,
                MachineName = request.MachineName?.Trim(),
                MachineType = request.MachineType?.Trim(),
                Description = request.Description?.Trim(),
                IsActive = (sbyte)(request.IsActive ? 1 : 0),
            };

            await machineRepo.AddAsync(machine);
            await _unitOfWork.SaveChangesAsync();

            return new MachineListDto
            {
                Id = machine.Id,
                MachineCode = machine.MachineCode,
                MachineName = machine.MachineName,
                MachineType = machine.MachineType,
                IsActive = machine.IsActive == 1,
                Description = machine.Description,
            };
        }

        public async Task<MachineListDto> UpdateMachineAsync(int id, UpdateMachineRequest request)
        {
            var machineRepo = _unitOfWork.Repository<Machine>();
            var machine = await machineRepo.GetByIdAsync(id)
                ?? throw new KeyNotFoundException("ไม่พบข้อมูลเครื่องจักร");

            // If machineCode is being changed, check uniqueness
            if (request.MachineCode != null)
            {
                var newCode = request.MachineCode.Trim().ToUpper();
                if (newCode != machine.MachineCode)
                {
                    var duplicate = await machineRepo.FirstOrDefaultAsync(
                        m => m.MachineCode == newCode && m.Id != id);
                    if (duplicate != null)
                        throw new InvalidOperationException("รหัสเครื่องจักรนี้มีอยู่ในระบบแล้ว");
                    machine.MachineCode = newCode;
                }
            }

            if (request.MachineName != null)
                machine.MachineName = request.MachineName.Trim();

            if (request.MachineType != null)
                machine.MachineType = request.MachineType.Trim();

            if (request.Description != null)
                machine.Description = request.Description.Trim();

            if (request.IsActive.HasValue)
                machine.IsActive = (sbyte)(request.IsActive.Value ? 1 : 0);

            try
            {
                machineRepo.Update(machine);
                await _unitOfWork.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                throw new InvalidOperationException(
                    "ไม่สามารถแก้ไขรหัสเครื่องจักรได้ เนื่องจากมีข้อมูลการผลิตที่เชื่อมโยงอยู่");
            }

            return new MachineListDto
            {
                Id = machine.Id,
                MachineCode = machine.MachineCode,
                MachineName = machine.MachineName,
                MachineType = machine.MachineType,
                IsActive = machine.IsActive == 1,
                Description = machine.Description,
            };
        }

        public async Task DeleteMachineAsync(int id)
        {
            var machineRepo = _unitOfWork.Repository<Machine>();
            var machine = await machineRepo.GetByIdAsync(id)
                ?? throw new KeyNotFoundException("ไม่พบข้อมูลเครื่องจักร");

            try
            {
                machineRepo.Delete(machine);
                await _unitOfWork.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                throw new InvalidOperationException(
                    "ไม่สามารถลบเครื่องจักรได้ เนื่องจากมีข้อมูลการผลิตที่เชื่อมโยงอยู่");
            }
        }
    }
}
