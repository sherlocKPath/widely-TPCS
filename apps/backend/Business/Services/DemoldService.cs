using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Services;

public class DemoldService : IDemoldService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ThepvimolDbContext _thepvimolDb;

    public DemoldService(IUnitOfWork unitOfWork, ThepvimolDbContext thepvimolDb)
    {
        _unitOfWork = unitOfWork;
        _thepvimolDb = thepvimolDb;
    }

    public async Task<PaginatedResult<DemoldListDto>> GetListAsync(DemoldFilterRequest filter)
    {
        var productLookup = await _thepvimolDb.VwProducts
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        var query = _unitOfWork.Repository<Demold>().Query()
            .Include(d => d.Shift)
            .Include(d => d.DemoldItems)
                .ThenInclude(di => di.PackSize)
            .Include(d => d.DemoldItems)
                .ThenInclude(di => di.DemoldStaffs)
            .AsQueryable();

        // Filter by date range
        if (filter.StartDate.HasValue)
            query = query.Where(d => d.DemoldDate >= DateOnly.FromDateTime(filter.StartDate.Value));

        if (filter.EndDate.HasValue)
            query = query.Where(d => d.DemoldDate <= DateOnly.FromDateTime(filter.EndDate.Value));

        // Filter by JobNo or ProductCode (on DemoldItems)
        if (!string.IsNullOrWhiteSpace(filter.JobNo))
            query = query.Where(d => d.DemoldItems.Any(di =>
                di.JobNo != null && di.JobNo.Contains(filter.JobNo)));

        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
            query = query.Where(d => d.DemoldItems.Any(di =>
                di.ProductCode.Contains(filter.ProductCode)));

        var totalCount = await query.CountAsync();

        var demolds = await query
            .OrderByDescending(d => d.DemoldDate)
            .ThenByDescending(d => d.CreatedAt)
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync();

        var items = demolds.Select(d => new DemoldListDto
        {
            Id = d.Id,
            DemoldDate = d.DemoldDate,
            ShiftName = d.Shift?.Name,
            StartTime = d.StartTime,
            EndTime = d.EndTime,
            Remark = d.Remark,
            CreatedBy = d.CreatedBy,
            UpdatedBy = d.UpdatedBy,
            ItemCount = d.DemoldItems.Count,
            StaffCount = d.DemoldItems.SelectMany(di => di.DemoldStaffs).Select(s => s.StaffId).Distinct().Count(),
            TotalQty = d.DemoldItems.SelectMany(di => di.DemoldStaffs).Sum(s => s.QtySum ?? 0),
            Items = d.DemoldItems.Select(di => new DemoldItemSummaryDto
            {
                Id = di.Id,
                JobNo = di.JobNo,
                ProductCode = di.ProductCode,
                ProductShortName = productLookup.TryGetValue(di.ProductCode, out var sn) ? sn : di.ProductCode,
                PackSizeCode = di.PackSize?.PackSizeCode,
                PackSizeAmount = di.PackSizeAmount,
                StaffCount = di.DemoldStaffs.Count,
                TotalQty = di.DemoldStaffs.Sum(s => s.QtySum ?? 0),
            }).ToList(),
        }).ToList();

        return new PaginatedResult<DemoldListDto>(items, totalCount, filter.Page, filter.PageSize);
    }

    public async Task<CreateDemoldResponse> CreateAsync(CreateDemoldRequest request, string? username)
    {
        var shift = await _unitOfWork.Repository<Shift>().Query()
            .FirstOrDefaultAsync(s => s.Id == request.ShiftId)
            ?? throw new InvalidOperationException("ไม่พบข้อมูลกะผลิต");

        var demold = new Demold
        {
            Id = Guid.NewGuid(),
            DemoldDate = request.DemoldDate,
            ShiftId = request.ShiftId,
            StartTime = shift.StartTime,
            EndTime = shift.EndTime,
            CreatedAt = DateTime.UtcNow,
            CreatedBy = username,
        };

        await _unitOfWork.Repository<Demold>().AddAsync(demold);
        await _unitOfWork.SaveChangesAsync();

        return new CreateDemoldResponse { Id = demold.Id };
    }

    public async Task<DemoldDetailDto?> GetDetailAsync(Guid id)
    {
        var demold = await _unitOfWork.Repository<Demold>().Query()
            .Include(d => d.Shift)
            .Include(d => d.DemoldItems)
                .ThenInclude(di => di.PackSize)
            .Include(d => d.DemoldItems)
                .ThenInclude(di => di.DemoldStaffs)
                    .ThenInclude(ds => ds.Staff)
            .FirstOrDefaultAsync(d => d.Id == id);

        if (demold == null) return null;

        var productLookup = await _thepvimolDb.VwProducts
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        // ดึง JobStatus ของทุก job ที่ผูกกับ demold items นี้ (เพื่อให้ frontend lock เฉพาะ row ของ COMPLETED)
        var jobOrderIds = demold.DemoldItems.Select(di => di.JobOrderId).Distinct().ToList();
        var jobStatusLookup = await _unitOfWork.Repository<JobOrder>().Query()
            .Where(j => jobOrderIds.Contains(j.Id))
            .ToDictionaryAsync(j => j.Id, j => j.JobStatus);

        // Build items (columns)
        var items = demold.DemoldItems.Select(di => new DemoldItemDetailDto
        {
            Id = di.Id,
            JobOrderId = di.JobOrderId,
            JobNo = di.JobNo,
            ProductCode = di.ProductCode,
            ProductShortName = productLookup.TryGetValue(di.ProductCode, out var sn) ? sn : di.ProductCode,
            PackSizeId = di.PackSizeId,
            PackSizeAmount = di.PackSizeAmount,
            JobStatusCode = jobStatusLookup.TryGetValue(di.JobOrderId, out var jsc) ? jsc : "",
        }).ToList();

        // Build staffs (rows) — collect unique staff across all items
        var allStaffEntries = demold.DemoldItems
            .SelectMany(di => di.DemoldStaffs)
            .ToList();

        var uniqueStaffs = allStaffEntries
            .Select(ds => new { ds.StaffId, ds.Staff.StaffName })
            .DistinctBy(s => s.StaffId)
            .ToList();

        var staffs = uniqueStaffs.Select(s => new DemoldStaffDetailDto
        {
            StaffId = s.StaffId,
            StaffName = s.StaffName,
            Performances = demold.DemoldItems.Select(di =>
            {
                var entry = allStaffEntries.FirstOrDefault(ds =>
                    ds.StaffId == s.StaffId && ds.DemoldItemId == di.Id);
                return new DemoldPerformanceDto
                {
                    Id = entry?.Id,
                    DemoldItemId = di.Id,
                    QtyA = entry?.QtyA,
                    QtyB = entry?.QtyB,
                };
            }).ToList(),
        }).ToList();

        return new DemoldDetailDto
        {
            Id = demold.Id,
            DemoldDate = demold.DemoldDate,
            ShiftId = demold.ShiftId,
            ShiftName = demold.Shift?.Name,
            StartTime = demold.StartTime,
            EndTime = demold.EndTime,
            Remark = demold.Remark,
            CreatedBy = demold.CreatedBy,
            Items = items,
            Staffs = staffs,
        };
    }

    public async Task SaveAsync(Guid id, SaveDemoldRequest request, string? username)
    {
        var demold = await _unitOfWork.Repository<Demold>().Query()
            .Include(d => d.DemoldItems)
                .ThenInclude(di => di.DemoldStaffs)
            .FirstOrDefaultAsync(d => d.Id == id)
            ?? throw new InvalidOperationException("ไม่พบข้อมูลบันทึกการแกะ");

        // Guard: ห้าม Job + Pack Size ซ้ำกันใน session เดียว
        var duplicateCombo = request.Items
            .GroupBy(i => new { i.JobOrderId, i.PackSizeId })
            .FirstOrDefault(g => g.Count() > 1);
        if (duplicateCombo != null)
        {
            var sample = duplicateCombo.First();
            throw new InvalidOperationException(
                $"Job {sample.JobNo ?? sample.JobOrderId.ToString()} กับ Pack ({sample.PackSizeAmount} ชิ้น) ถูกเพิ่มซ้ำในรายการเดียวกัน");
        }

        // Update header
        demold.StartTime = request.StartTime;
        demold.EndTime = request.EndTime;
        demold.Remark = request.Remark;
        demold.UpdatedAt = DateTime.UtcNow;
        demold.UpdatedBy = username;

        var demoldItemRepo = _unitOfWork.Repository<DemoldItem>();
        var demoldStaffRepo = _unitOfWork.Repository<DemoldStaff>();

        // Remove all existing staff entries first (will recreate from request)
        var allExistingStaffs = demold.DemoldItems.SelectMany(di => di.DemoldStaffs).ToList();
        foreach (var staff in allExistingStaffs)
            demoldStaffRepo.Delete(staff);

        // Guard: ห้ามลบรายการของ Job ที่ปิดงานแล้ว (UI ป้องกันแล้ว — กันเหตุ tampering API)
        var jobIdsInDemold = demold.DemoldItems.Select(di => di.JobOrderId).Distinct().ToList();
        var completedJobIds = (await _unitOfWork.Repository<JobOrder>().Query()
            .Where(j => jobIdsInDemold.Contains(j.Id) && j.JobStatus == "COMPLETED")
            .Select(j => j.Id)
            .ToListAsync()).ToHashSet();

        // Sync items — remove items not in request
        var requestItemIds = request.Items.Where(i => i.Id.HasValue).Select(i => i.Id!.Value).ToHashSet();

        if (completedJobIds.Count > 0)
        {
            var illegallyRemoved = demold.DemoldItems
                .Where(di => completedJobIds.Contains(di.JobOrderId) && !requestItemIds.Contains(di.Id))
                .Select(di => di.JobNo ?? "-")
                .Distinct()
                .ToList();
            if (illegallyRemoved.Count > 0)
            {
                throw new InvalidOperationException(
                    $"ไม่สามารถลบรายการของ Job ที่ปิดงานแล้วได้: {string.Join(", ", illegallyRemoved)}");
            }
        }

        var itemsToRemove = demold.DemoldItems.Where(di => !requestItemIds.Contains(di.Id)).ToList();
        foreach (var item in itemsToRemove)
            demoldItemRepo.Delete(item);

        // Build ordered list of item GUIDs (by index in request.Items)
        // ใช้ index เพื่อ map กับ performances ของ staff
        var resolvedItemIds = new List<Guid>();

        foreach (var reqItem in request.Items)
        {
            if (reqItem.Id.HasValue)
            {
                // Update existing item
                var existing = demold.DemoldItems.FirstOrDefault(di => di.Id == reqItem.Id.Value);
                if (existing != null)
                {
                    existing.JobOrderId = reqItem.JobOrderId;
                    existing.JobNo = reqItem.JobNo;
                    existing.ProductCode = reqItem.ProductCode;
                    existing.PackSizeId = reqItem.PackSizeId;
                    existing.PackSizeAmount = reqItem.PackSizeAmount;
                    existing.UpdatedAt = DateTime.UtcNow;
                    resolvedItemIds.Add(existing.Id);
                }
            }
            else
            {
                // Add new item
                var newItem = new DemoldItem
                {
                    Id = Guid.NewGuid(),
                    DemoldId = id,
                    JobOrderId = reqItem.JobOrderId,
                    JobNo = reqItem.JobNo,
                    ProductCode = reqItem.ProductCode,
                    PackSizeId = reqItem.PackSizeId,
                    PackSizeAmount = reqItem.PackSizeAmount,
                    CreatedAt = DateTime.UtcNow,
                };
                await demoldItemRepo.AddAsync(newItem);
                resolvedItemIds.Add(newItem.Id);
            }
        }

        // Create staff entries from request — ใช้ ItemIndex เพื่อ resolve เป็น real GUID
        foreach (var reqStaff in request.Staffs)
        {
            foreach (var perf in reqStaff.Performances)
            {
                if ((perf.QtyA ?? 0) == 0 && (perf.QtyB ?? 0) == 0)
                    continue; // Skip empty entries

                if (perf.ItemIndex < 0 || perf.ItemIndex >= resolvedItemIds.Count)
                    continue; // Skip invalid index

                var newStaff = new DemoldStaff
                {
                    Id = Guid.NewGuid(),
                    DemoldId = id,
                    DemoldItemId = resolvedItemIds[perf.ItemIndex],
                    StaffId = reqStaff.StaffId,
                    QtyA = perf.QtyA,
                    QtyB = perf.QtyB,
                    QtySum = (perf.QtyA ?? 0) + (perf.QtyB ?? 0),
                    CreatedAt = DateTime.UtcNow,
                };
                await demoldStaffRepo.AddAsync(newStaff);
            }
        }

        await _unitOfWork.SaveChangesAsync();
    }

    public async Task<bool> DeleteAsync(Guid id)
    {
        var demold = await _unitOfWork.Repository<Demold>().Query()
            .Include(d => d.DemoldItems)
            .FirstOrDefaultAsync(d => d.Id == id);

        if (demold == null) return false;

        // ลบได้เฉพาะบันทึกที่ไม่มีรายการแล้ว — ต้องลบรายการ (Job) ออกให้หมดก่อน
        if (demold.DemoldItems.Any())
            throw new InvalidOperationException("ไม่สามารถลบได้ กรุณาลบรายการทั้งหมดออกจากบันทึกการแกะนี้ก่อน");

        _unitOfWork.Repository<Demold>().Delete(demold);
        await _unitOfWork.SaveChangesAsync();

        return true;
    }

    public async Task<List<JobOrderLookupDto>> LookupJobOrdersAsync(string? search)
    {
        var productLookup = await _thepvimolDb.VwProducts
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        var query = _unitOfWork.Repository<JobOrder>().Query()
            .Where(j => j.IsCancelled != true)
            .Where(j => j.JobStatus == "IN_PRODUCTION");

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(j =>
                (j.JobNo != null && j.JobNo.Contains(term)) ||
                j.ProductCode.Contains(term));
        }

        var jobs = await query
            .OrderByDescending(j => j.OrderDate)
            .Take(50)
            .ToListAsync();

        return jobs.Select(j => new JobOrderLookupDto
        {
            Id = j.Id,
            JobNo = j.JobNo ?? "",
            ProductCode = j.ProductCode,
            ProductShortName = productLookup.TryGetValue(j.ProductCode, out var sn) ? sn : null,
        }).ToList();
    }

    public async Task<List<PackSizeLookupDto>> LookupPackSizesAsync(string productCode)
    {
        var packSizes = await _unitOfWork.Repository<ItemPackSize>().Query()
            .Where(p => p.ProductCode == productCode)
            .ToListAsync();

        return packSizes.Select(p => new PackSizeLookupDto
        {
            Id = p.Id,
            PackSizeCode = p.PackSizeCode,
            Amount = p.Amount ?? 0,
            PackAmount = p.PackAmount ?? 0,
        }).ToList();
    }

    public async Task<List<DemoldValidationDto>> GetDemoldValidationAsync(List<Guid> jobOrderIds, Guid? excludeDemoldId = null)
    {
        if (jobOrderIds == null || jobOrderIds.Count == 0)
            return new List<DemoldValidationDto>();

        // 1. Molding totals: SUM(QtyA + QtyB) per JobOrderId
        var moldingTotals = await _unitOfWork.Repository<ProductionOrder>().Query()
            .Where(po => po.JobOrderId.HasValue && jobOrderIds.Contains(po.JobOrderId.Value))
            .SelectMany(po => po.ProductionRecords, (po, pr) => new
            {
                JobOrderId = po.JobOrderId!.Value,
                QtyA = pr.QtyA ?? 0,
                QtyB = pr.QtyB ?? 0,
            })
            .GroupBy(x => x.JobOrderId)
            .Select(g => new
            {
                JobOrderId = g.Key,
                TotalQty = g.Sum(x => x.QtyA + x.QtyB),
            })
            .ToDictionaryAsync(x => x.JobOrderId, x => x.TotalQty);

        // 2. Has cutting: check which jobs have CuttingItem records
        var jobsWithCutting = await _unitOfWork.Repository<CuttingItem>().Query()
            .Where(ci => jobOrderIds.Contains(ci.JobOrderId))
            .Select(ci => ci.JobOrderId)
            .Distinct()
            .ToHashSetAsync();

        // 3. Existing demold pieces across ALL days (excluding current demold session)
        var demoldStaffQuery = _unitOfWork.Repository<DemoldStaff>().Query()
            .Where(ds => jobOrderIds.Contains(ds.DemoldItem.JobOrderId));

        if (excludeDemoldId.HasValue)
            demoldStaffQuery = demoldStaffQuery.Where(ds => ds.DemoldId != excludeDemoldId.Value);

        var existingDemold = await demoldStaffQuery
            .GroupBy(ds => new { ds.DemoldItem.JobOrderId, ds.DemoldItem.PackSizeAmount, ds.Demold.DemoldDate })
            .Select(g => new
            {
                g.Key.JobOrderId,
                g.Key.PackSizeAmount,
                g.Key.DemoldDate,
                TotalPacks = g.Sum(ds => ds.QtySum ?? 0),
            })
            .ToListAsync();

        // Convert packs to pieces, then aggregate per (JobOrderId, DemoldDate) to build a date breakdown
        var existingDemoldByJob = existingDemold
            .GroupBy(x => x.JobOrderId)
            .ToDictionary(
                g => g.Key,
                g => g
                    .GroupBy(x => x.DemoldDate)
                    .Select(dg => new DemoldByDateDto
                    {
                        Date = dg.Key,
                        Pieces = dg.Sum(x => (double)x.TotalPacks * x.PackSizeAmount),
                    })
                    .OrderBy(d => d.Date)
                    .ToList()
            );

        // 4. Get JobNo for each job
        var jobOrders = await _unitOfWork.Repository<JobOrder>().Query()
            .Where(j => jobOrderIds.Contains(j.Id))
            .Select(j => new { j.Id, j.JobNo })
            .ToListAsync();

        // 5. Get MolPiece from VwOrder by JobNo
        var jobNos = jobOrders.Select(j => j.JobNo).Where(n => !string.IsNullOrEmpty(n)).ToList();
        var vwOrders = await _thepvimolDb.VwOrders
            .Where(v => jobNos.Contains(v.JobNo))
            .Select(v => new { v.JobNo, v.MolPiece })
            .ToDictionaryAsync(v => v.JobNo, v => v.MolPiece);

        // 6. Build result
        return jobOrders.Select(jo => new DemoldValidationDto
        {
            JobOrderId = jo.Id,
            JobNo = jo.JobNo,
            MoldingTotalQty = moldingTotals.GetValueOrDefault(jo.Id, 0),
            HasCutting = jobsWithCutting.Contains(jo.Id),
            MolPiece = !string.IsNullOrEmpty(jo.JobNo) && vwOrders.TryGetValue(jo.JobNo, out var mp) ? mp : null,
            ExistingDemoldByDate = existingDemoldByJob.GetValueOrDefault(jo.Id, new List<DemoldByDateDto>()),
        }).ToList();
    }
}
