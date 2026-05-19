using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Services;

public class JobOrderService : IJobOrderService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ThepvimolDbContext _thepvimolDb;

    public JobOrderService(IUnitOfWork unitOfWork, ThepvimolDbContext thepvimolDb)
    {
        _unitOfWork = unitOfWork;
        _thepvimolDb = thepvimolDb;
    }

    public async Task<PaginatedResult<JobOrderDto>> GetJobOrdersAsync(JobOrderFilterRequest filter)
    {
        // 1. Product lookup สำหรับ ShortCode
        var productLookup = await _thepvimolDb.VwProducts
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        // 2. Query จาก job_order table อย่างเดียว (ต้อง sync ก่อน)
        // Check if there is an existing ProductionOrder for this JobId
        var query = _unitOfWork.Repository<JobOrder>().Query()
            .Include(j => j.JobStatusNavigation)
            .Include(j => j.ProductionOrders) // we need to check if ProductionOrder exists
            .Where(j => !j.IsCancelled)
            .AsQueryable();

        // 3. Apply server-side filters
        if (!string.IsNullOrWhiteSpace(filter.JobNo))
            query = query.Where(j => j.JobNo.Contains(filter.JobNo));

        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
        {
            var pc = filter.ProductCode;
            query = query.Where(j => j.ProductCode.Contains(pc) || (j.ProductName != null && j.ProductName.Contains(pc)));
        }
        
        // <<< เพิ่ม Logic การค้นหาตรงนี้ >>>
        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var searchTerm = filter.Search.ToLower().Trim();
            query = query.Where(j => 
                j.JobNo.ToLower().Contains(searchTerm) || 
                j.ProductCode.ToLower().Contains(searchTerm)
            );
        }

        if (filter.StartDate.HasValue)
        {
            var startDate = DateOnly.FromDateTime(filter.StartDate.Value);
            query = query.Where(j => j.OrderDate >= startDate);
        }

        if (filter.EndDate.HasValue)
        {
            var endDate = DateOnly.FromDateTime(filter.EndDate.Value);
            query = query.Where(j => j.OrderDate <= endDate);
        }

        if (!string.IsNullOrWhiteSpace(filter.Status))
        {
            var statuses = filter.Status
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .ToList();

            query = query.Where(j => statuses.Contains(j.JobStatus));
        }

        // 4. Count + Paginate (server-side)
        var totalCount = await query.CountAsync();

        // JobNo format: J{NNN}/{MMYY} e.g. J017/0369
        // Sort by YYMM desc, then running number desc
        var items = await query
            .OrderByDescending(j => j.JobNo.Substring(7, 2) + j.JobNo.Substring(5, 2))
            .ThenByDescending(j => j.JobNo.Substring(1, 3))
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync();

        // 5. Aggregate progress counts for the current page (batched per jobOrderId)
        var pageJobIds = items.Select(j => j.Id).ToList();

        var rollCounts = await _unitOfWork.Repository<MaterialRequisition>().Query()
            .Where(m => pageJobIds.Contains(m.JobOrderId))
            .GroupBy(m => m.JobOrderId)
            .Select(g => new { JobOrderId = g.Key, Total = g.Sum(m => m.Amount ?? 0m) })
            .ToDictionaryAsync(x => x.JobOrderId, x => x.Total);

        var vacPieces = await _unitOfWork.Repository<ProductionOrder>().Query()
            .Where(po => po.JobOrderId.HasValue && pageJobIds.Contains(po.JobOrderId.Value))
            .SelectMany(po => po.ProductionRecords, (po, pr) => new
            {
                JobOrderId = po.JobOrderId!.Value,
                Pieces = (pr.QtyA ?? 0) + (pr.QtyB ?? 0),
            })
            .GroupBy(x => x.JobOrderId)
            .Select(g => new { JobOrderId = g.Key, Total = g.Sum(x => x.Pieces) })
            .ToDictionaryAsync(x => x.JobOrderId, x => x.Total);

        var cutPieces = await _unitOfWork.Repository<CuttingItem>().Query()
            .Where(ci => pageJobIds.Contains(ci.JobOrderId))
            .SelectMany(ci => ci.CuttingStaffs, (ci, cs) => new
            {
                JobOrderId = ci.JobOrderId,
                Qty = cs.QtySum ?? 0,
            })
            .GroupBy(x => x.JobOrderId)
            .Select(g => new { JobOrderId = g.Key, Total = g.Sum(x => x.Qty) })
            .ToDictionaryAsync(x => x.JobOrderId, x => x.Total);

        var demoldPieces = await _unitOfWork.Repository<DemoldItem>().Query()
            .Where(di => pageJobIds.Contains(di.JobOrderId))
            .SelectMany(di => di.DemoldStaffs, (di, ds) => new
            {
                JobOrderId = di.JobOrderId,
                Pieces = (ds.QtySum ?? 0) * di.PackSizeAmount,
            })
            .GroupBy(x => x.JobOrderId)
            .Select(g => new { JobOrderId = g.Key, Total = g.Sum(x => x.Pieces) })
            .ToDictionaryAsync(x => x.JobOrderId, x => x.Total);

        // 6. Map เป็น DTO
        var dtos = items.Select(j =>
        {
            var shortCode = productLookup.TryGetValue(j.ProductCode, out var sc) ? sc : j.ProductCode;

            return new JobOrderDto
            {
                Id          = j.Id,
                JobNo       = j.JobNo,
                ProductCode = j.ProductCode,
                ShortCode   = shortCode,
                Quantity    = (int)j.OrderQty,
                OrderDate   = j.OrderDate.ToDateTime(TimeOnly.MinValue),
                StatusCode  = j.JobStatus,
                StatusName  = j.JobStatusNavigation?.StatusName ?? j.JobStatus,
                HasMoldingRecord = j.ProductionOrders.Any(),
                RollCount    = rollCounts.TryGetValue(j.Id, out var rc) ? rc : (decimal?)null,
                VacPieces    = vacPieces.TryGetValue(j.Id, out var vp) ? vp : (int?)null,
                CutPieces    = cutPieces.TryGetValue(j.Id, out var cp) ? cp : (int?)null,
                DemoldPieces = demoldPieces.TryGetValue(j.Id, out var dp) ? dp : (int?)null,
            };
        }).ToList();

        return new PaginatedResult<JobOrderDto>(dtos, totalCount, filter.Page, filter.PageSize);
    }

    public async Task<List<VacRecordDto>> GetVacRecordsAsync(Guid jobOrderId)
    {
        var rows = await _unitOfWork.Repository<ProductionOrder>().Query()
            .Where(po => po.JobOrderId == jobOrderId)
            .SelectMany(po => po.ProductionRecords, (po, pr) => new
            {
                RecordProductionDate = pr.ProductionDate,
                OrderProductionDate = po.ProductionDate,
                MachineCode = po.Machine.MachineCode,
                pr.MaterialCode,
                pr.LotNo,
                pr.MaterialProductionDate,
                pr.RollQty,
                pr.Weight,
                pr.QtyA,
                pr.QtyB,
                pr.QtyDefect,
            })
            .ToListAsync();

        return rows
            .Select(r => new
            {
                EffectiveDate = r.RecordProductionDate ?? r.OrderProductionDate,
                r.MachineCode,
                r.MaterialCode,
                r.LotNo,
                r.MaterialProductionDate,
                r.RollQty,
                r.Weight,
                r.QtyA,
                r.QtyB,
                r.QtyDefect,
            })
            .GroupBy(r => new { r.EffectiveDate, r.MachineCode, r.LotNo, r.MaterialCode, r.MaterialProductionDate })
            .Select(g => new VacRecordDto
            {
                ProductionDate = g.Key.EffectiveDate.ToDateTime(TimeOnly.MinValue),
                MachineCode = g.Key.MachineCode,
                MaterialCode = g.Key.MaterialCode,
                LotNo = g.Key.LotNo,
                MaterialProductionDate = g.Key.MaterialProductionDate?.ToDateTime(TimeOnly.MinValue),
                RollQty = g.Sum(x => x.RollQty ?? 0m),
                Weight = g.Sum(x => x.Weight ?? 0m),
                QtyA = g.Sum(x => x.QtyA ?? 0),
                QtyB = g.Sum(x => x.QtyB ?? 0),
                QtyDefect = g.Sum(x => x.QtyDefect ?? 0),
            })
            .OrderBy(r => r.ProductionDate)
            .ThenBy(r => r.MachineCode)
            .ThenBy(r => r.LotNo)
            .ToList();
    }

    public async Task<List<CutRecordDto>> GetCutRecordsAsync(Guid jobOrderId)
    {
        var rows = await _unitOfWork.Repository<CuttingItem>().Query()
            .Where(ci => ci.JobOrderId == jobOrderId)
            .Select(ci => new
            {
                CuttingDate = ci.Cutting.CuttingDate,
                ci.MachineCode,
                QtyA = ci.CuttingStaffs.Sum(s => s.QtyA ?? 0),
                QtyB = ci.CuttingStaffs.Sum(s => s.QtyB ?? 0),
            })
            .ToListAsync();

        return rows
            .Select(r => new CutRecordDto
            {
                CuttingDate = r.CuttingDate.ToDateTime(TimeOnly.MinValue),
                MachineCode = r.MachineCode,
                QtyA = r.QtyA,
                QtyB = r.QtyB,
                QtyDefect = 0,
            })
            .OrderBy(r => r.CuttingDate)
            .ThenBy(r => r.MachineCode)
            .ToList();
    }

    public async Task<List<DemoldRecordDto>> GetDemoldRecordsAsync(Guid jobOrderId)
    {
        var rows = await _unitOfWork.Repository<DemoldItem>().Query()
            .Where(di => di.JobOrderId == jobOrderId)
            .Select(di => new
            {
                DemoldDate = di.Demold.DemoldDate,
                PackSizeAmount = di.PackSizeAmount,
                QtyA = di.DemoldStaffs.Sum(s => s.QtyA ?? 0),
                QtyB = di.DemoldStaffs.Sum(s => s.QtyB ?? 0),
            })
            .ToListAsync();

        return rows
            .Select(r => new DemoldRecordDto
            {
                DemoldDate = r.DemoldDate.ToDateTime(TimeOnly.MinValue),
                PackSizeAmount = r.PackSizeAmount,
                QtyA = r.QtyA * r.PackSizeAmount,
                QtyB = r.QtyB * r.PackSizeAmount,
                QtyDefect = 0,
            })
            .OrderBy(r => r.DemoldDate)
            .ThenBy(r => r.PackSizeAmount)
            .ToList();
    }
}