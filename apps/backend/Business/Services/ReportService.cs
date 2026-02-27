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
        var matQuery = _unitOfWork.Repository<MaterialRequisition>().Query()
            .Include(m => m.JobOrder).AsQueryable();

        var prodQuery = _unitOfWork.Repository<ProductionRecord>().Query()
            .Include(p => p.ProductionOrder).ThenInclude(po => po.JobOrder).AsQueryable();

        // Appy filters if necessary (Job, Product)
        if (!string.IsNullOrWhiteSpace(filter.JobNo))
        {
            matQuery = matQuery.Where(m => (m.JobNo != null && m.JobNo.Contains(filter.JobNo)) || (m.JobOrder != null && m.JobOrder.JobNo.Contains(filter.JobNo)));
            prodQuery = prodQuery.Where(p => p.ProductionOrder != null && p.ProductionOrder.JobOrder != null && p.ProductionOrder.JobOrder.JobNo.Contains(filter.JobNo));
        }
        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
        {
            matQuery = matQuery.Where(m => (m.ProductCode != null && m.ProductCode.Contains(filter.ProductCode)) || (m.JobOrder != null && m.JobOrder.ProductCode.Contains(filter.ProductCode)));
            prodQuery = prodQuery.Where(p => p.ProductionOrder != null && p.ProductionOrder.JobOrder != null && p.ProductionOrder.JobOrder.ProductCode.Contains(filter.ProductCode));
        }

        var materials = await matQuery.ToListAsync();
        var moldings = await prodQuery.ToListAsync();

        var left = materials.Select(m => new 
        {
            OrderDate = m.ProductionDate,
            ProductCode = m.ProductCode ?? m.JobOrder?.ProductCode ?? "",
            LotNo = m.LotNo ?? m.JobNo ?? m.JobOrder?.JobNo ?? "",
            MaterialAmount = m.Amount ?? 0,
            MoldingAmount = 0
        });

        var right = moldings.Select(p => new
        {
            OrderDate = p.ProductionDate ?? p.ProductionOrder?.ProductionDate,
            ProductCode = p.ProductionOrder?.JobOrder?.ProductCode ?? "",
            LotNo = p.LotNo ?? p.ProductionOrder?.JobOrder?.JobNo ?? "",
            MaterialAmount = 0,
            MoldingAmount = (p.QtyA ?? 0) + (p.QtyB ?? 0)
        });

        var combinedRaw = left.Concat(right);

        // Date filter
        if (!string.IsNullOrWhiteSpace(filter.StartDate) && DateOnly.TryParse(filter.StartDate, out var sd))
        {
            combinedRaw = combinedRaw.Where(x => x.OrderDate >= sd);
        }
        if (!string.IsNullOrWhiteSpace(filter.EndDate) && DateOnly.TryParse(filter.EndDate, out var ed))
        {
            combinedRaw = combinedRaw.Where(x => x.OrderDate <= ed);
        }

        var allItems = combinedRaw
            .GroupBy(x => new { x.OrderDate, x.ProductCode, x.LotNo })
            .Select(g => new MoldingVsMaterialItemDto
            {
                Date = g.Key.OrderDate?.ToString("yyyy-MM-dd") ?? "",
                ProductCode = g.Key.ProductCode,
                LotNo = string.IsNullOrEmpty(g.Key.LotNo) ? "-" : g.Key.LotNo,
                MaterialDate = g.Any(x => x.MaterialAmount > 0) ? g.Key.OrderDate?.ToString("dd/MM/yyyy") : null,
                MaterialTotalAmount = g.Sum(x => x.MaterialAmount),
                MoldingDate = g.Any(x => x.MoldingAmount > 0) ? g.Key.OrderDate?.ToString("dd/MM/yyyy") : null,
                MoldingTotalGood = g.Sum(x => x.MoldingAmount),
                Difference = g.Sum(x => x.MoldingAmount) - g.Sum(x => x.MaterialAmount)
            })
            .Where(x => x.MaterialTotalAmount > 0 || x.MoldingTotalGood > 0)
            .OrderByDescending(x => x.Date).ThenBy(x => x.ProductCode).ThenBy(x => x.LotNo)
            .ToList();

        var summary = new MoldingVsMaterialSummaryDto
        {
            TotalMaterialAmount = allItems.Sum(i => i.MaterialTotalAmount),
            TotalMoldingGood = allItems.Sum(i => i.MoldingTotalGood),
        };

        return Paginate(allItems, summary, filter);
    }

    // ────────────── Report 2: แกะสินค้า vs เข้าคลัง ──────────────

    public async Task<DemoldVsWarehouseReportDto> GetDemoldVsWarehouseAsync(ReportFilterRequest filter)
    {
        var whQuery = _unitOfWork.Repository<GoodsReceiptItem>().Query()
            .Include(g => g.GoodsReceipt)
            .Include(g => g.GoodsReceiptSlots)
            .Include(g => g.JobOrder).AsQueryable();

        var demoldQuery = _unitOfWork.Repository<DemoldItem>().Query()
            .Include(d => d.Demold)
            .Include(d => d.DemoldStaffs)
            .Include(d => d.JobOrder).AsQueryable();

        // Filters
        if (!string.IsNullOrWhiteSpace(filter.JobNo))
        {
            whQuery = whQuery.Where(w => (w.JobOrder != null && w.JobOrder.JobNo.Contains(filter.JobNo)));
            demoldQuery = demoldQuery.Where(d => (d.JobNo != null && d.JobNo.Contains(filter.JobNo)) || (d.JobOrder != null && d.JobOrder.JobNo.Contains(filter.JobNo)));
        }
        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
        {
            whQuery = whQuery.Where(w => w.ProductCode.Contains(filter.ProductCode));
            demoldQuery = demoldQuery.Where(d => d.ProductCode.Contains(filter.ProductCode));
        }

        var whItems = await whQuery.ToListAsync();
        var demoldItems = await demoldQuery.ToListAsync();

        var left = whItems.Select(w => 
        {
            var slots = w.GoodsReceiptSlots.Select(s => s.Qty).ToList();
            var totalPcs = slots.Where(v => v.HasValue).Sum(v => v!.Value) + (w.RemainderQty ?? 0);
            return new 
            {
                OrderDate = w.GoodsReceipt?.ReceiptDate,
                ProductCode = w.ProductCode,
                JobNo = w.JobOrder?.JobNo ?? "",
                WarehousePcs = totalPcs,
                DemoldQty = 0
            };
        });

        var right = demoldItems.Select(d => new
        {
            OrderDate = d.Demold?.DemoldDate,
            ProductCode = d.ProductCode,
            JobNo = d.JobNo ?? d.JobOrder?.JobNo ?? "",
            WarehousePcs = 0,
            DemoldQty = d.DemoldStaffs.Sum(s => (s.QtyA ?? 0) + (s.QtyB ?? 0))
        });

        var combinedRaw = left.Concat(right);

        if (!string.IsNullOrWhiteSpace(filter.StartDate) && DateOnly.TryParse(filter.StartDate, out var sd))
        {
            combinedRaw = combinedRaw.Where(x => x.OrderDate >= sd);
        }
        if (!string.IsNullOrWhiteSpace(filter.EndDate) && DateOnly.TryParse(filter.EndDate, out var ed))
        {
            combinedRaw = combinedRaw.Where(x => x.OrderDate <= ed);
        }

        var allItems = combinedRaw
            .GroupBy(x => new { x.OrderDate, x.ProductCode, x.JobNo })
            .Select(g => new DemoldVsWarehouseItemDto
            {
                Date = g.Key.OrderDate?.ToString("yyyy-MM-dd") ?? "",
                ProductCode = g.Key.ProductCode,
                JobNo = string.IsNullOrEmpty(g.Key.JobNo) ? "-" : g.Key.JobNo,
                WarehouseDate = g.Any(x => x.WarehousePcs > 0) ? g.Key.OrderDate?.ToString("dd/MM/yyyy") : null,
                WarehouseTotalPcs = g.Sum(x => x.WarehousePcs),
                DemoldDate = g.Any(x => x.DemoldQty > 0) ? g.Key.OrderDate?.ToString("dd/MM/yyyy") : null,
                DemoldTotalQty = g.Sum(x => x.DemoldQty),
                Difference = g.Sum(x => x.WarehousePcs) - g.Sum(x => x.DemoldQty)
            })
            .Where(x => x.WarehouseTotalPcs > 0 || x.DemoldTotalQty > 0)
            .OrderByDescending(x => x.Date).ThenBy(x => x.ProductCode).ThenBy(x => x.JobNo)
            .ToList();

        var summary = new DemoldVsWarehouseSummaryDto
        {
            TotalWarehousePcs = allItems.Sum(i => i.WarehouseTotalPcs),
            TotalDemoldQty = allItems.Sum(i => i.DemoldTotalQty),
        };

        return Paginate(allItems, summary, filter);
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
