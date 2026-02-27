using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Report;

namespace TPCS.Api.Business.Services;

public class ReportService : IReportService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ThepvimolDbContext _thepvimolDb;

    public ReportService(IUnitOfWork unitOfWork, ThepvimolDbContext thepvimolDb)
    {
        _unitOfWork = unitOfWork;
        _thepvimolDb = thepvimolDb;
    }

    // ────────────── Report 1: ขึ้นรูป vs เบิกวัตถุดิบ ──────────────

    public async Task<MoldingVsMaterialReportDto> GetMoldingVsMaterialAsync(ReportFilterRequest filter)
    {
        var statusLookup = await _unitOfWork.Repository<JobStatus>().Query()
            .ToDictionaryAsync(s => s.StatusCode, s => s.StatusName);

        var query = _unitOfWork.Repository<JobOrder>().Query()
            .Include(j => j.ProductionOrders).ThenInclude(p => p.ProductionRecords)
            .Include(j => j.MaterialRequisitions)
            .Where(j => !j.IsCancelled);

        // Filters
        if (!string.IsNullOrWhiteSpace(filter.JobNo))
            query = query.Where(j => j.JobNo.Contains(filter.JobNo));
        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
            query = query.Where(j => j.ProductCode.Contains(filter.ProductCode));
        if (!string.IsNullOrWhiteSpace(filter.StartDate) && DateOnly.TryParse(filter.StartDate, out var sd))
            query = query.Where(j => j.OrderDate >= sd);
        if (!string.IsNullOrWhiteSpace(filter.EndDate) && DateOnly.TryParse(filter.EndDate, out var ed))
            query = query.Where(j => j.OrderDate <= ed);

        // ต้องมีข้อมูลอย่างน้อย 1 ฝั่ง
        query = query.Where(j => j.ProductionOrders.Any() || j.MaterialRequisitions.Any());

        var jobs = await query.OrderByDescending(j => j.OrderDate).ThenBy(j => j.JobNo).ToListAsync();

        var items = jobs.Select(job =>
        {
            var records = job.ProductionOrders.SelectMany(p => p.ProductionRecords).ToList();
            var matItems = job.MaterialRequisitions;

            return new MoldingVsMaterialItemDto
            {
                JobOrderId = job.Id,
                JobNo = job.JobNo,
                ProductCode = job.ProductCode,
                ProductName = job.ProductName,
                OrderQty = job.OrderQty,
                MoldingRecordCount = records.Count,
                MoldingQtyA = records.Sum(r => r.QtyA ?? 0),
                MoldingQtyB = records.Sum(r => r.QtyB ?? 0),
                MoldingQtyDefect = records.Sum(r => r.QtyDefect ?? 0),
                MoldingTotalGood = records.Sum(r => (r.QtyA ?? 0) + (r.QtyB ?? 0)),
                MaterialItemCount = matItems.Count,
                MaterialTotalRolls = matItems.Sum(r => r.Amount ?? 0),
                StatusCode = job.JobStatus,
                StatusName = statusLookup.TryGetValue(job.JobStatus, out var sn) ? sn : job.JobStatus,
            };
        }).ToList();

        var summary = new MoldingVsMaterialSummaryDto
        {
            TotalJobs = items.Count,
            TotalMoldingGood = items.Sum(i => i.MoldingTotalGood),
            TotalMoldingDefect = items.Sum(i => i.MoldingQtyDefect),
            TotalMaterialRolls = items.Sum(i => i.MaterialTotalRolls),
            JobsWithMolding = items.Count(i => i.MoldingRecordCount > 0),
            JobsWithMaterial = items.Count(i => i.MaterialItemCount > 0),
        };

        return Paginate(items, summary, filter);
    }

    // ────────────── Report 2: แกะสินค้า vs เข้าคลัง ──────────────

    public async Task<DemoldVsWarehouseReportDto> GetDemoldVsWarehouseAsync(ReportFilterRequest filter)
    {
        var statusLookup = await _unitOfWork.Repository<JobStatus>().Query()
            .ToDictionaryAsync(s => s.StatusCode, s => s.StatusName);

        var query = _unitOfWork.Repository<JobOrder>().Query()
            .Include(j => j.DemoldItems).ThenInclude(d => d.DemoldStaffs)
            .Include(j => j.GoodsReceiptItems).ThenInclude(g => g.GoodsReceiptSlots)
            .Where(j => !j.IsCancelled);

        // Filters
        if (!string.IsNullOrWhiteSpace(filter.JobNo))
            query = query.Where(j => j.JobNo.Contains(filter.JobNo));
        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
            query = query.Where(j => j.ProductCode.Contains(filter.ProductCode));
        if (!string.IsNullOrWhiteSpace(filter.StartDate) && DateOnly.TryParse(filter.StartDate, out var sd))
            query = query.Where(j => j.OrderDate >= sd);
        if (!string.IsNullOrWhiteSpace(filter.EndDate) && DateOnly.TryParse(filter.EndDate, out var ed))
            query = query.Where(j => j.OrderDate <= ed);

        query = query.Where(j => j.DemoldItems.Any() || j.GoodsReceiptItems.Any());

        var jobs = await query.OrderByDescending(j => j.OrderDate).ThenBy(j => j.JobNo).ToListAsync();

        var items = jobs.Select(job =>
        {
            var demoldItems = job.DemoldItems;
            var whItems = job.GoodsReceiptItems;

            // แกะสินค้า: รวม QtyA + QtyB จาก DemoldStaff ทุก item
            var demoldTotalQty = demoldItems
                .SelectMany(d => d.DemoldStaffs)
                .Sum(s => (s.QtyA ?? 0) + (s.QtyB ?? 0));

            // เข้าคลัง: นับกล่อง + ชิ้น จาก slots
            var totalBoxes = 0;
            var totalPcs = 0;
            foreach (var whItem in whItems)
            {
                var slots = whItem.GoodsReceiptSlots.Select(s => s.Qty).ToList();
                totalBoxes += slots.Count(v => v.HasValue && v.Value > 0);
                totalPcs += slots.Where(v => v.HasValue).Sum(v => v!.Value) + (whItem.RemainderQty ?? 0);
            }

            return new DemoldVsWarehouseItemDto
            {
                JobOrderId = job.Id,
                JobNo = job.JobNo,
                ProductCode = job.ProductCode,
                ProductName = job.ProductName,
                OrderQty = job.OrderQty,
                DemoldItemCount = demoldItems.Count,
                DemoldTotalQty = demoldTotalQty,
                WarehouseItemCount = whItems.Count,
                WarehouseTotalBoxes = totalBoxes,
                WarehouseTotalPcs = totalPcs,
                StatusCode = job.JobStatus,
                StatusName = statusLookup.TryGetValue(job.JobStatus, out var sn) ? sn : job.JobStatus,
            };
        }).ToList();

        var summary = new DemoldVsWarehouseSummaryDto
        {
            TotalJobs = items.Count,
            TotalDemoldQty = items.Sum(i => i.DemoldTotalQty),
            TotalWarehouseBoxes = items.Sum(i => i.WarehouseTotalBoxes),
            TotalWarehousePcs = items.Sum(i => i.WarehouseTotalPcs),
            JobsWithDemold = items.Count(i => i.DemoldItemCount > 0),
            JobsWithWarehouse = items.Count(i => i.WarehouseItemCount > 0),
        };

        return Paginate(items, summary, filter);
    }

    // ────────────── Helpers ──────────────

    private static MoldingVsMaterialReportDto Paginate(
        List<MoldingVsMaterialItemDto> items, MoldingVsMaterialSummaryDto summary, ReportFilterRequest filter)
    {
        var page = Math.Max(1, filter.Page);
        var pageSize = Math.Max(1, filter.PageSize);
        return new MoldingVsMaterialReportDto
        {
            Items = items.Skip((page - 1) * pageSize).Take(pageSize).ToList(),
            Summary = summary,
            TotalCount = items.Count,
            Page = page,
            PageSize = pageSize,
            TotalPages = (int)Math.Ceiling((double)items.Count / pageSize),
        };
    }

    private static DemoldVsWarehouseReportDto Paginate(
        List<DemoldVsWarehouseItemDto> items, DemoldVsWarehouseSummaryDto summary, ReportFilterRequest filter)
    {
        var page = Math.Max(1, filter.Page);
        var pageSize = Math.Max(1, filter.PageSize);
        return new DemoldVsWarehouseReportDto
        {
            Items = items.Skip((page - 1) * pageSize).Take(pageSize).ToList(),
            Summary = summary,
            TotalCount = items.Count,
            Page = page,
            PageSize = pageSize,
            TotalPages = (int)Math.Ceiling((double)items.Count / pageSize),
        };
    }
}
