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
        // ── ฝั่งเบิกวัตถุดิบ ──
        var matQuery = _unitOfWork.Repository<MaterialRequisition>().Query()
            .Include(m => m.JobOrder).AsQueryable();

        // ── ฝั่งการผลิต (แกะสินค้า) ──
        var demoldQuery = _unitOfWork.Repository<DemoldItem>().Query()
            .Include(d => d.Demold)
            .Include(d => d.DemoldStaffs)
            .Include(d => d.JobOrder).AsQueryable();

        // Apply filters
        if (!string.IsNullOrWhiteSpace(filter.JobNo))
        {
            matQuery = matQuery.Where(m =>
                (m.JobNo != null && m.JobNo.Contains(filter.JobNo)) ||
                (m.JobOrder != null && m.JobOrder.JobNo.Contains(filter.JobNo)));
            demoldQuery = demoldQuery.Where(d =>
                (d.JobNo != null && d.JobNo.Contains(filter.JobNo)) ||
                (d.JobOrder != null && d.JobOrder.JobNo.Contains(filter.JobNo)));
        }
        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
        {
            matQuery = matQuery.Where(m =>
                (m.ProductCode != null && m.ProductCode.Contains(filter.ProductCode)) ||
                (m.JobOrder != null && m.JobOrder.ProductCode.Contains(filter.ProductCode)));
            demoldQuery = demoldQuery.Where(d =>
                d.ProductCode.Contains(filter.ProductCode));
        }

        var materials = await matQuery.ToListAsync();
        var demoldItems = await demoldQuery.ToListAsync();

        var left = materials.Select(m => new
        {
            OrderDate = m.ProductionDate,
            ProductCode = m.ProductCode ?? m.JobOrder?.ProductCode ?? "",
            LotNo = m.LotNo ?? m.JobNo ?? m.JobOrder?.JobNo ?? "",
            MaterialAmount = m.Amount ?? 0,
            DemoldAmount = 0
        });

        var right = demoldItems.Select(d => new
        {
            OrderDate = (DateOnly?)d.Demold.DemoldDate,
            ProductCode = d.ProductCode ?? d.JobOrder?.ProductCode ?? "",
            LotNo = d.JobNo ?? d.JobOrder?.JobNo ?? "",
            MaterialAmount = 0,
            DemoldAmount = d.DemoldStaffs.Sum(s => s.QtySum ?? 0)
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

        var grouped = combinedRaw
            .GroupBy(x => new { x.OrderDate, x.ProductCode, x.LotNo })
            .Select(g =>
            {
                var hasMaterial = g.Any(x => x.MaterialAmount > 0);
                var hasDemold = g.Any(x => x.DemoldAmount > 0);
                var lotNo = string.IsNullOrEmpty(g.Key.LotNo) ? "-" : g.Key.LotNo;

                return new
                {
                    SortDate = g.Key.OrderDate,
                    SortProductCode = g.Key.ProductCode,
                    SortLotNo = g.Key.LotNo,
                    Dto = new MoldingVsMaterialItemDto
                    {
                        MaterialDate = hasMaterial ? g.Key.OrderDate?.ToString("dd/MM/yyyy") : null,
                        MaterialProductCode = hasMaterial ? g.Key.ProductCode : null,
                        MaterialLotNo = hasMaterial ? lotNo : null,
                        MaterialTotalAmount = g.Sum(x => x.MaterialAmount),

                        DemoldDate = hasDemold ? g.Key.OrderDate?.ToString("dd/MM/yyyy") : null,
                        DemoldProductCode = hasDemold ? g.Key.ProductCode : null,
                        DemoldLotNo = hasDemold ? lotNo : null,
                        DemoldTotalQty = g.Sum(x => x.DemoldAmount),

                        Difference = g.Sum(x => x.MaterialAmount) - g.Sum(x => x.DemoldAmount)
                    }
                };
            })
            .Where(x => x.Dto.MaterialTotalAmount > 0 || x.Dto.DemoldTotalQty > 0)
            .ToList();

        // Dynamic sort
        var isDesc = string.Equals(filter.SortDirection, "desc", StringComparison.OrdinalIgnoreCase);
        List<MoldingVsMaterialItemDto> allItems;
        {
            var sf = filter.SortField?.ToLower();
            var ordered = sf switch
            {
                "materialdate" => isDesc ? grouped.OrderByDescending(x => x.SortDate) : grouped.OrderBy(x => x.SortDate),
                "materialproductcode" => isDesc ? grouped.OrderByDescending(x => x.SortProductCode) : grouped.OrderBy(x => x.SortProductCode),
                "materiallotno" => isDesc ? grouped.OrderByDescending(x => x.SortLotNo) : grouped.OrderBy(x => x.SortLotNo),
                "materialtotalamount" => isDesc ? grouped.OrderByDescending(x => x.Dto.MaterialTotalAmount) : grouped.OrderBy(x => x.Dto.MaterialTotalAmount),
                "demolddate" => isDesc ? grouped.OrderByDescending(x => x.SortDate) : grouped.OrderBy(x => x.SortDate),
                "demoldproductcode" => isDesc ? grouped.OrderByDescending(x => x.SortProductCode) : grouped.OrderBy(x => x.SortProductCode),
                "demoldlotno" => isDesc ? grouped.OrderByDescending(x => x.SortLotNo) : grouped.OrderBy(x => x.SortLotNo),
                "demoldtotalqty" => isDesc ? grouped.OrderByDescending(x => x.Dto.DemoldTotalQty) : grouped.OrderBy(x => x.Dto.DemoldTotalQty),
                "difference" => isDesc ? grouped.OrderByDescending(x => x.Dto.Difference) : grouped.OrderBy(x => x.Dto.Difference),
                _ => grouped.OrderByDescending(x => x.SortDate).ThenBy(x => x.SortProductCode).ThenBy(x => x.SortLotNo),
            };
            allItems = ordered.Select(x => x.Dto).ToList();
        }

        var summary = new MoldingVsMaterialSummaryDto
        {
            TotalMaterialAmount = allItems.Sum(i => i.MaterialTotalAmount),
            TotalDemoldQty = allItems.Sum(i => i.DemoldTotalQty),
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
            return new 
            {
                OrderDate = w.GoodsReceipt?.ReceiptDate,
                ProductCode = w.ProductCode,
                JobNo = w.JobOrder?.JobNo ?? "",
                WarehousePcs = w.PieceQty ?? 0,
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

        var grouped = combinedRaw
            .GroupBy(x => new { x.OrderDate, x.ProductCode, x.JobNo })
            .Select(g =>
            {
                var hasWarehouse = g.Any(x => x.WarehousePcs > 0);
                var hasDemold = g.Any(x => x.DemoldQty > 0);
                var jobNo = string.IsNullOrEmpty(g.Key.JobNo) ? "-" : g.Key.JobNo;

                return new
                {
                    SortDate = g.Key.OrderDate,
                    SortProductCode = g.Key.ProductCode,
                    SortJobNo = g.Key.JobNo,
                    Dto = new DemoldVsWarehouseItemDto
                    {
                        WarehouseDate = hasWarehouse ? g.Key.OrderDate?.ToString("dd/MM/yyyy") : null,
                        WarehouseProductCode = hasWarehouse ? g.Key.ProductCode : null,
                        WarehouseJobNo = hasWarehouse ? jobNo : null,
                        WarehouseTotalPcs = g.Sum(x => x.WarehousePcs),

                        DemoldDate = hasDemold ? g.Key.OrderDate?.ToString("dd/MM/yyyy") : null,
                        DemoldProductCode = hasDemold ? g.Key.ProductCode : null,
                        DemoldJobNo = hasDemold ? jobNo : null,
                        DemoldTotalQty = g.Sum(x => x.DemoldQty),

                        Difference = g.Sum(x => x.WarehousePcs) - g.Sum(x => x.DemoldQty)
                    }
                };
            })
            .Where(x => x.Dto.WarehouseTotalPcs > 0 || x.Dto.DemoldTotalQty > 0)
            .ToList();

        // Dynamic sort
        var isDesc = string.Equals(filter.SortDirection, "desc", StringComparison.OrdinalIgnoreCase);
        List<DemoldVsWarehouseItemDto> allItems;
        {
            var sf = filter.SortField?.ToLower();
            var ordered = sf switch
            {
                "warehousedate" => isDesc ? grouped.OrderByDescending(x => x.SortDate) : grouped.OrderBy(x => x.SortDate),
                "warehouseproductcode" => isDesc ? grouped.OrderByDescending(x => x.SortProductCode) : grouped.OrderBy(x => x.SortProductCode),
                "warehousejobno" => isDesc ? grouped.OrderByDescending(x => x.SortJobNo) : grouped.OrderBy(x => x.SortJobNo),
                "warehousetotalpcs" => isDesc ? grouped.OrderByDescending(x => x.Dto.WarehouseTotalPcs) : grouped.OrderBy(x => x.Dto.WarehouseTotalPcs),
                "demolddate" => isDesc ? grouped.OrderByDescending(x => x.SortDate) : grouped.OrderBy(x => x.SortDate),
                "demoldproductcode" => isDesc ? grouped.OrderByDescending(x => x.SortProductCode) : grouped.OrderBy(x => x.SortProductCode),
                "demoldjobno" => isDesc ? grouped.OrderByDescending(x => x.SortJobNo) : grouped.OrderBy(x => x.SortJobNo),
                "demoldtotalqty" => isDesc ? grouped.OrderByDescending(x => x.Dto.DemoldTotalQty) : grouped.OrderBy(x => x.Dto.DemoldTotalQty),
                "difference" => isDesc ? grouped.OrderByDescending(x => x.Dto.Difference) : grouped.OrderBy(x => x.Dto.Difference),
                _ => grouped.OrderByDescending(x => x.SortDate).ThenBy(x => x.SortProductCode).ThenBy(x => x.SortJobNo),
            };
            allItems = ordered.Select(x => x.Dto).ToList();
        }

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
        // pageSize <= 0 → export all (ไม่ paginate)
        if (filter.PageSize <= 0)
        {
            return new MoldingVsMaterialReportDto
            {
                Items = items,
                Summary = summary,
                TotalCount = items.Count,
                Page = 1,
                PageSize = items.Count,
                TotalPages = 1,
            };
        }

        var page = Math.Max(1, filter.Page);
        var pageSize = filter.PageSize;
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
        // pageSize <= 0 → export all (ไม่ paginate)
        if (filter.PageSize <= 0)
        {
            return new DemoldVsWarehouseReportDto
            {
                Items = items,
                Summary = summary,
                TotalCount = items.Count,
                Page = 1,
                PageSize = items.Count,
                TotalPages = 1,
            };
        }

        var page = Math.Max(1, filter.Page);
        var pageSize = filter.PageSize;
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
