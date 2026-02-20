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

        public async Task<List<MachineListDto>> GetAllMachinesAsync(string? search)
        {
            var machineRepo = _unitOfWork.Repository<Machine>();
            IQueryable<Machine> query = machineRepo.Query();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(m =>
                    m.MachineCode.ToLower().Contains(term) ||
                    (m.MachineName != null && m.MachineName.ToLower().Contains(term)));
            }

            return await query
                .OrderBy(m => m.MachineCode)
                .Select(m => new MachineListDto
                {
                    MachineCode = m.MachineCode,
                    MachineName = m.MachineName,
                })
                .ToListAsync();
        }

        public async Task<MachineListDto> CreateMachineAsync(CreateMachineRequest request)
        {
            var machineRepo = _unitOfWork.Repository<Machine>();

            var existing = await machineRepo.GetByIdAsync(request.MachineCode.Trim().ToUpper());
            if (existing != null)
                throw new InvalidOperationException("รหัสเครื่องจักรนี้มีอยู่ในระบบแล้ว");

            var machine = new Machine
            {
                MachineCode = request.MachineCode.Trim().ToUpper(),
                MachineName = request.MachineName?.Trim(),
            };

            await machineRepo.AddAsync(machine);
            await _unitOfWork.SaveChangesAsync();

            return new MachineListDto
            {
                MachineCode = machine.MachineCode,
                MachineName = machine.MachineName,
            };
        }

        public async Task<MachineListDto> UpdateMachineAsync(string machineCode, UpdateMachineRequest request)
        {
            var machineRepo = _unitOfWork.Repository<Machine>();
            var machine = await machineRepo.GetByIdAsync(machineCode)
                ?? throw new KeyNotFoundException("ไม่พบข้อมูลเครื่องจักร");

            if (request.MachineName != null)
                machine.MachineName = request.MachineName.Trim();

            machineRepo.Update(machine);
            await _unitOfWork.SaveChangesAsync();

            return new MachineListDto
            {
                MachineCode = machine.MachineCode,
                MachineName = machine.MachineName,
            };
        }

        public async Task DeleteMachineAsync(string machineCode)
        {
            var machineRepo = _unitOfWork.Repository<Machine>();
            var machine = await machineRepo.GetByIdAsync(machineCode)
                ?? throw new KeyNotFoundException("ไม่พบข้อมูลเครื่องจักร");

            try
            {
                machineRepo.Delete(machine);
                await _unitOfWork.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                throw new InvalidOperationException("ไม่สามารถลบเครื่องจักรได้ เนื่องจากมีข้อมูลการผลิตที่เชื่อมโยงอยู่");
            }
        }
    }
}
