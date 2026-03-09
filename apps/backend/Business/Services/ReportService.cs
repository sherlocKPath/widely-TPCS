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

        // ── ฝั่งขึ้นรูป (ProductionRecord → ProductionOrder → JobOrder) ──
        var prodQuery = _unitOfWork.Repository<ProductionRecord>().Query()
            .Include(r => r.ProductionOrder)
                .ThenInclude(po => po.JobOrder)
            .Where(r => r.ProductionOrder.JobOrderId != null
                     && r.ProductionOrder.JobOrder != null)
            .AsQueryable();

        // ── Apply text filters ──
        if (!string.IsNullOrWhiteSpace(filter.JobNo))
        {
            matQuery = matQuery.Where(m =>
                (m.JobNo != null && m.JobNo.Contains(filter.JobNo)) ||
                (m.JobOrder != null && m.JobOrder.JobNo.Contains(filter.JobNo)));
            prodQuery = prodQuery.Where(r =>
                r.ProductionOrder.JobOrder!.JobNo.Contains(filter.JobNo));
        }
        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
        {
            matQuery = matQuery.Where(m =>
                (m.ProductCode != null && m.ProductCode.Contains(filter.ProductCode)) ||
                (m.JobOrder != null && m.JobOrder.ProductCode.Contains(filter.ProductCode)));
            prodQuery = prodQuery.Where(r =>
                r.ProductionOrder.JobOrder!.ProductCode.Contains(filter.ProductCode));
        }

        // ── Materialize ──
        var materials = await matQuery.ToListAsync();
        var productions = await prodQuery.ToListAsync();

        // ── Group Material by (JobNo, MaterialCode, LotNo) ──
        var matGroups = materials
            .GroupBy(m => new
            {
                JobNo = m.JobNo ?? m.JobOrder?.JobNo ?? "",
                MaterialCode = m.MaterialCode ?? "",
                LotNo = m.LotNo ?? ""
            })
            .Select(g => new
            {
                g.Key.JobNo,
                g.Key.MaterialCode,
                g.Key.LotNo,
                ProductCode = g.First().ProductCode
                    ?? g.First().JobOrder?.ProductCode ?? "",
                MinDate = g.Min(x => x.ProductionDate),
                TotalAmount = g.Sum(x => x.Amount ?? 0)
            })
            .ToList();

        // ── Group Production by (JobNo, MaterialCode from JobOrder, LotNo) ──
        var prodGroups = productions
            .GroupBy(r => new
            {
                JobNo = r.ProductionOrder.JobOrder!.JobNo,
                MaterialCode = r.ProductionOrder.JobOrder!.MaterialCode ?? "",
                LotNo = r.LotNo ?? ""
            })
            .Select(g => new
            {
                g.Key.JobNo,
                g.Key.MaterialCode,
                g.Key.LotNo,
                ProductCode = g.First().ProductionOrder.JobOrder!.ProductCode,
                MinDate = g.Min(x => x.ProductionDate),
                RollCount = g.Count()
            })
            .ToList();

        // ── Full outer join on (JobNo, MaterialCode, LotNo) ──
        var allKeys = matGroups
            .Select(m => (m.JobNo, m.MaterialCode, m.LotNo))
            .Union(prodGroups.Select(p => (p.JobNo, p.MaterialCode, p.LotNo)))
            .ToList();

        var matDict = matGroups.ToDictionary(
            m => (m.JobNo, m.MaterialCode, m.LotNo));
        var prodDict = prodGroups.ToDictionary(
            p => (p.JobNo, p.MaterialCode, p.LotNo));

        var combined = allKeys.Select(key =>
        {
            matDict.TryGetValue(key, out var mat);
            prodDict.TryGetValue(key, out var prod);

            var materialAmount = mat?.TotalAmount ?? 0;
            var moldingRolls = prod?.RollCount ?? 0;

            return new
            {
                key.JobNo,
                ProductCode = mat?.ProductCode ?? prod?.ProductCode ?? "",
                key.MaterialCode,
                key.LotNo,
                MaterialDate = mat?.MinDate,
                MoldingDate = prod?.MinDate,
                MaterialAmount = materialAmount,
                MoldingRolls = moldingRolls,
                Difference = materialAmount - moldingRolls
            };
        }).ToList();

        // ── Date filter (show row if MaterialDate OR MoldingDate is in range) ──
        if (!string.IsNullOrWhiteSpace(filter.StartDate) && DateOnly.TryParse(filter.StartDate, out var sd))
        {
            combined = combined.Where(x =>
                (x.MaterialDate.HasValue && x.MaterialDate >= sd) ||
                (x.MoldingDate.HasValue && x.MoldingDate >= sd)
            ).ToList();
        }
        if (!string.IsNullOrWhiteSpace(filter.EndDate) && DateOnly.TryParse(filter.EndDate, out var ed))
        {
            combined = combined.Where(x =>
                (x.MaterialDate.HasValue && x.MaterialDate <= ed) ||
                (x.MoldingDate.HasValue && x.MoldingDate <= ed)
            ).ToList();
        }

        // ── Filter out empty rows ──
        combined = combined
            .Where(x => x.MaterialAmount > 0 || x.MoldingRolls > 0)
            .ToList();

        // ── Build DTOs with sort fields ──
        var withDtos = combined.Select(x => new
        {
            x.JobNo,
            x.ProductCode,
            x.MaterialCode,
            x.LotNo,
            x.MaterialDate,
            x.MoldingDate,
            Dto = new MoldingVsMaterialItemDto
            {
                JobNo = string.IsNullOrEmpty(x.JobNo) ? "-" : x.JobNo,
                ProductCode = string.IsNullOrEmpty(x.ProductCode) ? "-" : x.ProductCode,
                MaterialCode = string.IsNullOrEmpty(x.MaterialCode) ? "-" : x.MaterialCode,
                LotNo = string.IsNullOrEmpty(x.LotNo) ? "-" : x.LotNo,
                MaterialDate = x.MaterialDate?.ToString("dd/MM/yyyy"),
                MaterialAmount = x.MaterialAmount,
                MoldingDate = x.MoldingDate?.ToString("dd/MM/yyyy"),
                MoldingRolls = x.MoldingRolls,
                Difference = x.Difference
            }
        }).ToList();

        // ── Dynamic sort ──
        var isDesc = string.Equals(filter.SortDirection, "desc", StringComparison.OrdinalIgnoreCase);
        var sf = filter.SortField?.ToLower();

        var ordered = sf switch
        {
            "jobno" => isDesc ? withDtos.OrderByDescending(x => x.JobNo) : withDtos.OrderBy(x => x.JobNo),
            "productcode" => isDesc ? withDtos.OrderByDescending(x => x.ProductCode) : withDtos.OrderBy(x => x.ProductCode),
            "materialcode" => isDesc ? withDtos.OrderByDescending(x => x.MaterialCode) : withDtos.OrderBy(x => x.MaterialCode),
            "lotno" => isDesc ? withDtos.OrderByDescending(x => x.LotNo) : withDtos.OrderBy(x => x.LotNo),
            "materialdate" => isDesc ? withDtos.OrderByDescending(x => x.MaterialDate) : withDtos.OrderBy(x => x.MaterialDate),
            "materialamount" => isDesc ? withDtos.OrderByDescending(x => x.Dto.MaterialAmount) : withDtos.OrderBy(x => x.Dto.MaterialAmount),
            "moldingdate" => isDesc ? withDtos.OrderByDescending(x => x.MoldingDate) : withDtos.OrderBy(x => x.MoldingDate),
            "moldingrolls" => isDesc ? withDtos.OrderByDescending(x => x.Dto.MoldingRolls) : withDtos.OrderBy(x => x.Dto.MoldingRolls),
            "difference" => isDesc ? withDtos.OrderByDescending(x => x.Dto.Difference) : withDtos.OrderBy(x => x.Dto.Difference),
            _ => withDtos.OrderBy(x => x.JobNo).ThenBy(x => x.MaterialCode).ThenBy(x => x.LotNo),
        };

        var allItems = ordered.Select(x => x.Dto).ToList();

        var summary = new MoldingVsMaterialSummaryDto
        {
            TotalMaterialAmount = allItems.Sum(i => i.MaterialAmount),
            TotalMoldingRolls = allItems.Sum(i => i.MoldingRolls),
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
