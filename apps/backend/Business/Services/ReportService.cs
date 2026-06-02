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

        // ── Group Material by (JobNo, MaterialCode, LotNo, RequisitionDate) ──
        // วันเบิกต่างกัน → คนละกลุ่ม (เพื่อให้ผู้ใช้เห็นว่ามีคู่ที่ "หลงวัน")
        var matGroups = materials
            .GroupBy(m => new
            {
                JobNo = m.JobNo ?? m.JobOrder?.JobNo ?? "",
                MaterialCode = m.MaterialCode ?? "",
                LotNo = m.LotNo ?? "",
                Date = m.RequisitionDate
            })
            .Select(g => new
            {
                g.Key.JobNo,
                g.Key.MaterialCode,
                g.Key.LotNo,
                g.Key.Date,
                ProductCode = g.First().ProductCode
                    ?? g.First().JobOrder?.ProductCode ?? "",
                TotalAmount = g.Sum(x => x.Amount ?? 0)
            })
            .ToList();

        // ── Group Production by (JobNo, MaterialCode from JobOrder, LotNo, ProductionDate) ──
        var prodGroups = productions
            .Select(r => new
            {
                Record = r,
                EffectiveDate = (DateOnly?)(r.ProductionDate ?? r.ProductionOrder.ProductionDate)
            })
            .GroupBy(x => new
            {
                JobNo = x.Record.ProductionOrder.JobOrder!.JobNo,
                // รหัสวัตถุดิบ: ใช้จากตัว record ม้วนผลิตเป็นหลัก (ให้ตรงกับฝั่งเบิก & หน้า molding)
                // fallback ไปรหัสที่หัว Job เฉพาะตอน record ไม่มีรหัส (กัน group หลุดเป็นค่าว่าง)
                MaterialCode = x.Record.MaterialCode ?? x.Record.ProductionOrder.JobOrder!.MaterialCode ?? "",
                LotNo = x.Record.LotNo ?? "",
                Date = x.EffectiveDate
            })
            .Select(g => new
            {
                g.Key.JobNo,
                g.Key.MaterialCode,
                g.Key.LotNo,
                g.Key.Date,
                ProductCode = g.First().Record.ProductionOrder.JobOrder!.ProductCode,
                // จน.ม้วนผลิต = ผลรวม RollQty (ทศนิยม) ไม่ใช่จำนวนเรคคอร์ด
                RollQtySum = g.Sum(x => x.Record.RollQty ?? 0m)
            })
            .ToList();

        // ── Full outer join on (JobNo, MaterialCode, LotNo, Date) ──
        var allKeys = matGroups
            .Select(m => (m.JobNo, m.MaterialCode, m.LotNo, m.Date))
            .Union(prodGroups.Select(p => (p.JobNo, p.MaterialCode, p.LotNo, p.Date)))
            .ToList();

        var matDict = matGroups.ToDictionary(
            m => (m.JobNo, m.MaterialCode, m.LotNo, m.Date));
        var prodDict = prodGroups.ToDictionary(
            p => (p.JobNo, p.MaterialCode, p.LotNo, p.Date));

        var combined = allKeys.Select(key =>
        {
            matDict.TryGetValue(key, out var mat);
            prodDict.TryGetValue(key, out var prod);

            var materialAmount = mat?.TotalAmount ?? 0;
            var moldingRolls = prod?.RollQtySum ?? 0m;

            return new
            {
                key.JobNo,
                ProductCode = mat?.ProductCode ?? prod?.ProductCode ?? "",
                key.MaterialCode,
                key.LotNo,
                key.Date,
                HasMaterial = mat != null,
                HasProduction = prod != null,
                MaterialAmount = materialAmount,
                MoldingRolls = moldingRolls,
                Difference = materialAmount - moldingRolls
            };
        }).ToList();

        // ── Date filter (row's Date in range) ──
        if (!string.IsNullOrWhiteSpace(filter.StartDate) && DateOnly.TryParse(filter.StartDate, out var sd))
        {
            combined = combined.Where(x => x.Date.HasValue && x.Date >= sd).ToList();
        }
        if (!string.IsNullOrWhiteSpace(filter.EndDate) && DateOnly.TryParse(filter.EndDate, out var ed))
        {
            combined = combined.Where(x => x.Date.HasValue && x.Date <= ed).ToList();
        }

        // ── Filter out empty rows ──
        combined = combined
            .Where(x => x.MaterialAmount > 0 || x.MoldingRolls > 0)
            .ToList();

        // ── Exclude rows where both sides match exactly (Difference = 0) ──
        // เก็บแถวที่มีฝั่งเดียว (null diff ใน DTO) เพราะยังเป็นสิ่งที่ผู้ใช้ต้องเห็น
        if (filter.ExcludeZeroDiff)
        {
            combined = combined.Where(x => x.Difference != 0m).ToList();
        }

        // ── Build DTOs with sort fields ──
        var withDtos = combined.Select(x =>
        {
            var matExists = x.MaterialAmount > 0;
            var prodExists = x.MoldingRolls > 0;
            var displayDate = x.Date?.ToString("dd/MM/yyyy");

            return new
            {
                x.JobNo,
                x.ProductCode,
                x.MaterialCode,
                x.LotNo,
                MaterialDate = matExists ? x.Date : null,
                MoldingDate = prodExists ? x.Date : null,
                Dto = new MoldingVsMaterialItemDto
                {
                    JobNo = string.IsNullOrEmpty(x.JobNo) ? null : x.JobNo,

                    // Material side — populate only when material exists
                    MaterialDate = matExists ? displayDate : null,
                    MaterialProductCode = matExists ? (string.IsNullOrEmpty(x.ProductCode) ? null : x.ProductCode) : null,
                    MaterialCode = matExists ? (string.IsNullOrEmpty(x.MaterialCode) ? null : x.MaterialCode) : null,
                    MaterialLotNo = matExists ? (string.IsNullOrEmpty(x.LotNo) ? null : x.LotNo) : null,
                    MaterialAmount = x.MaterialAmount,

                    // Molding side — populate only when molding exists
                    MoldingDate = prodExists ? displayDate : null,
                    MoldingProductCode = prodExists ? (string.IsNullOrEmpty(x.ProductCode) ? null : x.ProductCode) : null,
                    MoldingMaterialCode = prodExists ? (string.IsNullOrEmpty(x.MaterialCode) ? null : x.MaterialCode) : null,
                    MoldingLotNo = prodExists ? (string.IsNullOrEmpty(x.LotNo) ? null : x.LotNo) : null,
                    MoldingRolls = x.MoldingRolls,

                    // ตีฝั่งที่หายเป็น 0 แล้วคำนวณ — null เฉพาะกรณีหายทั้งคู่ (filter empty ตัดไปแล้ว)
                    Difference = (matExists || prodExists) ? x.Difference : null
                }
            };
        }).ToList();

        // ── Dynamic sort ──
        var isDesc = string.Equals(filter.SortDirection, "desc", StringComparison.OrdinalIgnoreCase);
        var sf = filter.SortField?.ToLower();

        var ordered = sf switch
        {
            "jobno" => isDesc ? withDtos.OrderByDescending(x => x.JobNo) : withDtos.OrderBy(x => x.JobNo),
            "materialcode" => isDesc ? withDtos.OrderByDescending(x => x.MaterialCode) : withDtos.OrderBy(x => x.MaterialCode),
            "lotno" => isDesc ? withDtos.OrderByDescending(x => x.LotNo) : withDtos.OrderBy(x => x.LotNo),
            "materialdate" => isDesc ? withDtos.OrderByDescending(x => x.MaterialDate) : withDtos.OrderBy(x => x.MaterialDate),
            "materialamount" => isDesc ? withDtos.OrderByDescending(x => x.Dto.MaterialAmount) : withDtos.OrderBy(x => x.Dto.MaterialAmount),
            "moldingdate" => isDesc ? withDtos.OrderByDescending(x => x.MoldingDate) : withDtos.OrderBy(x => x.MoldingDate),
            "moldingrolls" => isDesc ? withDtos.OrderByDescending(x => x.Dto.MoldingRolls) : withDtos.OrderBy(x => x.Dto.MoldingRolls),
            "difference" => isDesc ? withDtos.OrderByDescending(x => x.Dto.Difference) : withDtos.OrderBy(x => x.Dto.Difference),
            _ => withDtos.OrderByDescending(x => x.MaterialDate ?? x.MoldingDate).ThenBy(x => x.ProductCode).ThenBy(x => x.LotNo),
        };

        var allItems = ordered.Select(x => x.Dto).ToList();

        var summary = new MoldingVsMaterialSummaryDto
        {
            TotalMaterialAmount = allItems.Sum(i => i.MaterialAmount),
            TotalMoldingRolls = allItems.Sum(i => i.MoldingRolls),
        };

        return Paginate(allItems, summary, filter);
    }

    // ────────────── Report 2: เข้าคลัง vs แกะสินค้า (Demold) ──────────────

    public async Task<DemoldVsWarehouseReportDto> GetDemoldVsWarehouseAsync(ReportFilterRequest filter)
    {
        // ── ฝั่งเข้าคลัง ──
        var whQuery = _unitOfWork.Repository<GoodsReceiptItem>().Query()
            .Include(g => g.GoodsReceipt)
            .Include(g => g.JobOrder).AsQueryable();

        // ── ฝั่งแกะสินค้า (DemoldItem → Demold + DemoldStaffs) ──
        var demoldQuery = _unitOfWork.Repository<DemoldItem>().Query()
            .Include(di => di.Demold)
            .Include(di => di.DemoldStaffs)
            .AsQueryable();

        // ── Apply text filters ──
        if (!string.IsNullOrWhiteSpace(filter.JobNo))
        {
            whQuery = whQuery.Where(w => w.JobOrder != null && w.JobOrder.JobNo.Contains(filter.JobNo));
            demoldQuery = demoldQuery.Where(di => di.JobNo != null && di.JobNo.Contains(filter.JobNo));
        }
        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
        {
            whQuery = whQuery.Where(w => w.ProductCode.Contains(filter.ProductCode));
            demoldQuery = demoldQuery.Where(di => di.ProductCode.Contains(filter.ProductCode));
        }

        // ── Materialize ──
        var whItems = await whQuery.ToListAsync();
        var demoldItems = await demoldQuery.ToListAsync();

        // ── Group Warehouse by (ProductCode, JobNo, ReceiptDate) ──
        // วันรับเข้าต่างกัน → คนละกลุ่ม (เพื่อให้ผู้ใช้เห็นว่ามีคู่ที่ "หลงวัน")
        var whGroups = whItems
            .GroupBy(w => new
            {
                ProductCode = w.ProductCode ?? "",
                JobNo = w.JobOrder?.JobNo ?? "",
                Date = w.GoodsReceipt?.ReceiptDate
            })
            .Select(g => new
            {
                g.Key.ProductCode,
                g.Key.JobNo,
                g.Key.Date,
                TotalPcs = g.Sum(x => (x.PieceQty ?? 0) + (x.RemainderQty ?? 0))
            })
            .ToList();

        // ── Group Demold by (ProductCode, JobNo, DemoldDate) — SUM(DemoldStaff.QtySum × PackSizeAmount) = ชิ้น ──
        var demoldGroups = demoldItems
            .GroupBy(di => new
            {
                ProductCode = di.ProductCode ?? "",
                JobNo = di.JobNo ?? "",
                Date = di.Demold?.DemoldDate
            })
            .Select(g => new
            {
                g.Key.ProductCode,
                g.Key.JobNo,
                g.Key.Date,
                TotalQty = g.Sum(di => di.DemoldStaffs.Sum(ds => (ds.QtySum ?? 0)) * di.PackSizeAmount)
            })
            .ToList();

        // ── Full outer join on (ProductCode, JobNo, Date) ──
        var allKeys = whGroups
            .Select(w => (w.ProductCode, w.JobNo, w.Date))
            .Union(demoldGroups.Select(d => (d.ProductCode, d.JobNo, d.Date)))
            .ToList();

        var whDict = whGroups.ToDictionary(w => (w.ProductCode, w.JobNo, w.Date));
        var demoldDict = demoldGroups.ToDictionary(d => (d.ProductCode, d.JobNo, d.Date));

        var combined = allKeys.Select(key =>
        {
            whDict.TryGetValue(key, out var wh);
            demoldDict.TryGetValue(key, out var demold);

            var warehousePcs = wh?.TotalPcs ?? 0;
            var demoldQty = demold?.TotalQty ?? 0;

            return new
            {
                key.ProductCode,
                key.JobNo,
                key.Date,
                HasWarehouse = wh != null,
                HasDemold = demold != null,
                WarehousePcs = warehousePcs,
                DemoldQty = demoldQty,
                Difference = warehousePcs - demoldQty
            };
        }).ToList();

        // ── Date filter (row's Date in range) ──
        if (!string.IsNullOrWhiteSpace(filter.StartDate) && DateOnly.TryParse(filter.StartDate, out var sd))
        {
            combined = combined.Where(x => x.Date.HasValue && x.Date >= sd).ToList();
        }
        if (!string.IsNullOrWhiteSpace(filter.EndDate) && DateOnly.TryParse(filter.EndDate, out var ed))
        {
            combined = combined.Where(x => x.Date.HasValue && x.Date <= ed).ToList();
        }

        // ── Filter out empty rows ──
        combined = combined
            .Where(x => x.WarehousePcs > 0 || x.DemoldQty > 0)
            .ToList();

        // ── Exclude rows where both sides match exactly (Difference = 0) ──
        // เก็บแถวที่มีฝั่งเดียว (null diff ใน DTO) เพราะยังเป็นสิ่งที่ผู้ใช้ต้องเห็น
        if (filter.ExcludeZeroDiff)
        {
            combined = combined.Where(x => x.Difference != 0).ToList();
        }

        // ── Build DTOs with sort fields ──
        var withDtos = combined.Select(x =>
        {
            var whExists = x.WarehousePcs > 0;
            var demoldExists = x.DemoldQty > 0;
            var jobNo = string.IsNullOrEmpty(x.JobNo) ? "-" : x.JobNo;
            var displayDate = x.Date?.ToString("dd/MM/yyyy");

            return new
            {
                x.ProductCode,
                x.JobNo,
                WarehouseDate = whExists ? x.Date : null,
                DemoldDate = demoldExists ? x.Date : null,
                Dto = new DemoldVsWarehouseItemDto
                {
                    // Warehouse side
                    WarehouseDate = whExists ? displayDate : null,
                    WarehouseProductCode = whExists ? (string.IsNullOrEmpty(x.ProductCode) ? null : x.ProductCode) : null,
                    WarehouseJobNo = whExists ? jobNo : null,
                    WarehouseTotalPcs = x.WarehousePcs,

                    // Demold side
                    DemoldDate = demoldExists ? displayDate : null,
                    DemoldProductCode = demoldExists ? (string.IsNullOrEmpty(x.ProductCode) ? null : x.ProductCode) : null,
                    DemoldJobNo = demoldExists ? jobNo : null,
                    DemoldTotalQty = x.DemoldQty,

                    // ตีฝั่งที่หายเป็น 0 แล้วคำนวณ — null เฉพาะกรณีหายทั้งคู่ (filter empty ตัดไปแล้ว)
                    Difference = (whExists || demoldExists) ? x.Difference : null
                }
            };
        }).ToList();

        // ── Dynamic sort ──
        var isDesc = string.Equals(filter.SortDirection, "desc", StringComparison.OrdinalIgnoreCase);
        var sf = filter.SortField?.ToLower();

        var ordered = sf switch
        {
            "jobno" => isDesc ? withDtos.OrderByDescending(x => x.JobNo) : withDtos.OrderBy(x => x.JobNo),
            "productcode" => isDesc ? withDtos.OrderByDescending(x => x.ProductCode) : withDtos.OrderBy(x => x.ProductCode),
            "warehousedate" => isDesc ? withDtos.OrderByDescending(x => x.WarehouseDate) : withDtos.OrderBy(x => x.WarehouseDate),
            "warehousetotalpcs" => isDesc ? withDtos.OrderByDescending(x => x.Dto.WarehouseTotalPcs) : withDtos.OrderBy(x => x.Dto.WarehouseTotalPcs),
            "demolddate" => isDesc ? withDtos.OrderByDescending(x => x.DemoldDate) : withDtos.OrderBy(x => x.DemoldDate),
            "demoldtotalqty" => isDesc ? withDtos.OrderByDescending(x => x.Dto.DemoldTotalQty) : withDtos.OrderBy(x => x.Dto.DemoldTotalQty),
            "difference" => isDesc ? withDtos.OrderByDescending(x => x.Dto.Difference) : withDtos.OrderBy(x => x.Dto.Difference),
            _ => withDtos.OrderByDescending(x => x.WarehouseDate ?? x.DemoldDate).ThenBy(x => x.ProductCode).ThenBy(x => x.JobNo),
        };

        var allItems = ordered.Select(x => x.Dto).ToList();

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
