using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Services;

public class ProductionOrderService : IProductionOrderService
{
    private const string CompletedStatus = "COMPLETED";

    private readonly IUnitOfWork _unitOfWork;
    private readonly ThepvimolDbContext _thepvimolDb;

    public ProductionOrderService(IUnitOfWork unitOfWork, ThepvimolDbContext thepvimolDb)
    {
        _unitOfWork = unitOfWork;
        _thepvimolDb = thepvimolDb;
    }

    private static void EnsureJobEditable(JobOrder? jobOrder)
    {
        if (jobOrder?.JobStatus == CompletedStatus)
        {
            throw new InvalidOperationException(
                "Job นี้ปิดงานแล้ว (ผลิตเสร็จ) ไม่สามารถแก้ไขข้อมูลการขึ้นรูปได้");
        }
    }

    private async Task EnsureProductionOrderEditableAsync(Guid productionOrderId)
    {
        var jobOrder = await _unitOfWork.Repository<ProductionOrder>().Query()
            .Where(p => p.Id == productionOrderId)
            .Select(p => p.JobOrder)
            .FirstOrDefaultAsync();
        EnsureJobEditable(jobOrder);
    }

    private async Task EnsureProductionRecordEditableAsync(Guid recordId)
    {
        var jobOrder = await _unitOfWork.Repository<ProductionRecord>().Query()
            .Where(r => r.Id == recordId)
            .Select(r => r.ProductionOrder.JobOrder)
            .FirstOrDefaultAsync();
        EnsureJobEditable(jobOrder);
    }

    public async Task<PaginatedResult<ProductionOrderListDto>> GetListAsync(ProductionOrderFilterRequest filter)
    {
        var query = _unitOfWork.Repository<ProductionOrder>().Query()
            .Include(p => p.JobOrder)
            .Include(p => p.Machine)
            .Include(p => p.Shift)
            .AsQueryable();

        // Apply filters
        if (!string.IsNullOrWhiteSpace(filter.JobNo))
            query = query.Where(p => p.JobOrder != null && p.JobOrder.JobNo.Contains(filter.JobNo));

        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
            query = query.Where(p => p.JobOrder != null && p.JobOrder.ProductCode.Contains(filter.ProductCode));

        if (!string.IsNullOrWhiteSpace(filter.MachineCode))
            query = query.Where(p => p.Machine != null && p.Machine.MachineCode.Contains(filter.MachineCode));

        if (!string.IsNullOrWhiteSpace(filter.Shift))
            query = query.Where(p => p.Shift != null && p.Shift.Name == filter.Shift);

        if (filter.StartDate.HasValue)
            query = query.Where(p => p.ProductionDate >= DateOnly.FromDateTime(filter.StartDate.Value));

        if (filter.EndDate.HasValue)
            query = query.Where(p => p.ProductionDate <= DateOnly.FromDateTime(filter.EndDate.Value));

        // Order by production date descending
        query = query.OrderByDescending(p => p.ProductionDate)
                     .ThenByDescending(p => p.StartTime);

        var totalCount = await query.CountAsync();

        var items = await query
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .Select(p => new ProductionOrderListDto
            {
                Id = p.Id,
                JobOrderId = p.JobOrderId ?? Guid.Empty,
                JobNo = p.JobOrder != null ? p.JobOrder.JobNo : "",
                ProductCode = p.JobOrder != null ? p.JobOrder.ProductCode : "",
                MachineId = p.MachineId,
                MachineCode = p.Machine != null ? p.Machine.MachineCode : "",
                MachineName = p.Machine != null ? (p.Machine.MachineName ?? p.Machine.MachineCode) : "",
                ProductionDate = p.ProductionDate,
                StartTime = p.StartTime,
                EndTime = p.EndTime,
                ShiftId = p.ShiftId,
                Shift = p.Shift != null ? p.Shift.Name : null,
                Color = p.Color,
                FilmCode = p.FilmCode,
                Remark = p.Remark,
                RollQtyTotal = p.ProductionRecords.Sum(r => r.RollQty ?? 0m),
            })
            .ToListAsync();

        return new PaginatedResult<ProductionOrderListDto>(items, totalCount, filter.Page, filter.PageSize);
    }

    public async Task<PaginatedResult<ProductionOrderGroupDto>> GetGroupedListAsync(ProductionOrderFilterRequest filter)
    {
        var query = _unitOfWork.Repository<JobOrder>().Query()
            .Include(j => j.JobStatusNavigation)
            .Include(j => j.ProductionOrders)
                .ThenInclude(p => p.Machine)
            .Include(j => j.ProductionOrders)
                .ThenInclude(p => p.Shift)
            .Include(j => j.ProductionOrders)
                .ThenInclude(p => p.ProductionRecords)
            .AsQueryable();

        // Filter by status (comma-separated)
        if (!string.IsNullOrWhiteSpace(filter.Status))
        {
            var statuses = filter.Status.Split(',').Select(s => s.Trim()).Where(s => s.Length > 0).ToList();
            query = query.Where(j => statuses.Contains(j.JobStatus));
        }

        if (!string.IsNullOrWhiteSpace(filter.JobNo))
            query = query.Where(j => j.JobNo.Contains(filter.JobNo));

        if (!string.IsNullOrWhiteSpace(filter.ProductCode))
            query = query.Where(j => j.ProductCode.Contains(filter.ProductCode));

        // Date filter: show job if any production order falls within range
        if (filter.StartDate.HasValue)
        {
            var startDate = DateOnly.FromDateTime(filter.StartDate.Value);
            query = query.Where(j => !j.ProductionOrders.Any() || j.ProductionOrders.Any(p => p.ProductionDate >= startDate));
        }
        if (filter.EndDate.HasValue)
        {
            var endDate = DateOnly.FromDateTime(filter.EndDate.Value);
            query = query.Where(j => !j.ProductionOrders.Any() || j.ProductionOrders.Any(p => p.ProductionDate <= endDate));
        }

        // JobNo format: J{NNN}/{MMYY} e.g. J017/0369
        // Sort by YYMM desc, then running number desc
        query = query
            .OrderByDescending(j => j.JobNo.Substring(7, 2) + j.JobNo.Substring(5, 2))
            .ThenByDescending(j => j.JobNo.Substring(1, 3));

        var totalCount = await query.CountAsync();

        var jobOrders = await query
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync();

        var productLookup = await _thepvimolDb.VwProducts
            .ToDictionaryAsync(p => p.ProductCode, p => p.ProductShortName ?? p.ProductCode);

        var items = jobOrders.Select(j => new ProductionOrderGroupDto
        {
            JobOrderId = j.Id,
            JobNo = j.JobNo,
            ProductCode = j.ProductCode,
            ShortCode = productLookup.TryGetValue(j.ProductCode, out var sc) ? sc : j.ProductCode,
            StatusCode = j.JobStatus,
            StatusName = j.JobStatusNavigation?.StatusName ?? j.JobStatus,
            OrderCount = j.ProductionOrders.Count,
            Orders = j.ProductionOrders
                .OrderByDescending(p => p.ProductionDate)
                .ThenByDescending(p => p.StartTime)
                .Select(p => new ProductionOrderListDto
                {
                    Id = p.Id,
                    JobOrderId = j.Id,
                    JobNo = j.JobNo,
                    ProductCode = j.ProductCode,
                    MachineId = p.MachineId,
                    MachineCode = p.Machine?.MachineCode ?? "",
                    MachineName = p.Machine?.MachineName ?? p.Machine?.MachineCode ?? "",
                    ProductionDate = p.ProductionDate,
                    StartTime = p.StartTime,
                    EndTime = p.EndTime,
                    ShiftId = p.ShiftId,
                    Shift = p.Shift?.Name,
                    Color = p.Color,
                    FilmCode = p.FilmCode,
                    Remark = p.Remark,
                    RollQtyTotal = p.ProductionRecords.Sum(r => r.RollQty ?? 0m),
                }).ToList(),
        }).ToList();

        return new PaginatedResult<ProductionOrderGroupDto>(items, totalCount, filter.Page, filter.PageSize);
    }

    public async Task<ProductionOrderDetailDto?> GetByIdAsync(Guid id)
    {
        var order = await _unitOfWork.Repository<ProductionOrder>().Query()
            .Include(p => p.JobOrder)
                .ThenInclude(j => j!.JobStatusNavigation)
            .Include(p => p.Machine)
            .Include(p => p.Shift)
            .Include(p => p.ProductionRecords)
            .Include(p => p.ProductionRollHeights)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (order == null) return null;

        var dto = MapToDetailDto(order, "edit");

        // ดึง mol_piece จาก VwOrder
        if (!string.IsNullOrEmpty(dto.JobNo))
        {
            var vwOrder = await _thepvimolDb.VwOrders
                .FirstOrDefaultAsync(v => v.JobNo == dto.JobNo);
            dto.MolPiece = vwOrder?.MolPiece;
        }

        return dto;
    }

    public async Task<ProductionOrderDetailDto?> GetByJobOrderIdAsync(Guid jobOrderId)
    {
        // 1. ค้นหา production_order ที่ผูกกับ job_order นี้
        var existingOrder = await _unitOfWork.Repository<ProductionOrder>().Query()
            .Include(p => p.JobOrder)
                .ThenInclude(j => j!.JobStatusNavigation)
            .Include(p => p.Machine)
            .Include(p => p.Shift)
            .Include(p => p.ProductionRecords)
            .Include(p => p.ProductionRollHeights)
            .FirstOrDefaultAsync(p => p.JobOrderId == jobOrderId);

        // 2. ถ้ามี production_order → mode = "edit"
        if (existingOrder != null)
        {
            var dto = MapToDetailDto(existingOrder, "edit");

            // ดึง mol_piece จาก VwOrder
            if (!string.IsNullOrEmpty(dto.JobNo))
            {
                var vwOrder = await _thepvimolDb.VwOrders
                    .FirstOrDefaultAsync(v => v.JobNo == dto.JobNo);
                dto.MolPiece = vwOrder?.MolPiece;
            }

            return dto;
        }

        // 3. ถ้ายังไม่มี production_order → mode = "create" ดึงข้อมูลจาก job_order + VwProduct
        var jobOrder = await _unitOfWork.Repository<JobOrder>().Query()
            .Include(j => j.JobStatusNavigation)
            .FirstOrDefaultAsync(j => j.Id == jobOrderId);

        if (jobOrder == null) return null;

        // ดึงข้อมูลสินค้าจาก VwProduct
        var product = await _thepvimolDb.VwProducts
            .FirstOrDefaultAsync(p => p.ProductCode == jobOrder.ProductCode);

        // ดึง mol_piece จาก VwOrder
        var vwOrderData = await _thepvimolDb.VwOrders
            .FirstOrDefaultAsync(v => v.JobNo == jobOrder.JobNo);

        return new ProductionOrderDetailDto
        {
            Id             = Guid.Empty,
            JobOrderId     = jobOrder.Id,
            JobNo          = jobOrder.JobNo,
            ProductCode    = jobOrder.ProductCode,
            ProductName    = jobOrder.ProductName,
            StatusCode     = jobOrder.JobStatus,
            StatusName     = jobOrder.JobStatusNavigation?.StatusName ?? jobOrder.JobStatus,
            MachineId      = 0,
            MachineCode    = "",
            MachineName    = "",
            ProductionDate = DateOnly.FromDateTime(DateTime.Today),
            StartTime      = new TimeOnly(7, 0),
            EndTime        = new TimeOnly(19, 0),
            ShiftId        = null,
            Shift          = null,
            Width          = product?.Width != null ? (decimal)product.Width : null,
            Length         = product?.Length != null ? (decimal)product.Length : null,
            Height         = product?.Height != null ? (decimal)product.Height : null,
            Thickness      = product?.Thickness != null ? (decimal)product.Thickness : null,
            Color          = product?.Color,
            FilmCode       = null,
            Remark         = null,
            OrderQty       = (int)jobOrder.OrderQty,
            MaterialCode   = jobOrder.MaterialCode,
            MolPiece       = vwOrderData?.MolPiece,
            Mode           = "create",
            Records        = [],
            RollHeights    = [],
        };
    }

    public async Task<bool> SaveRollHeightsAsync(SaveProductionRollHeightRequest request)
    {
        await EnsureProductionOrderEditableAsync(request.ProductionOrderId);

        var order = await _unitOfWork.Repository<ProductionOrder>().Query()
            .Include(p => p.ProductionRollHeights)
            .FirstOrDefaultAsync(p => p.Id == request.ProductionOrderId);

        if (order == null) return false;

        // Clear existing heights
        foreach (var height in order.ProductionRollHeights.ToList())
        {
            _unitOfWork.Repository<ProductionRollHeight>().Delete(height);
        }

        // Add new ones
        var newHeights = request.Heights.Select(h => new ProductionRollHeight
        {
            Id = Guid.NewGuid(),
            ProductionOrderId = order.Id,
            IndexNo = h.IndexNo,
            Height = h.Height
        }).ToList();

        foreach (var newHeight in newHeights)
        {
            await _unitOfWork.Repository<ProductionRollHeight>().AddAsync(newHeight);
        }
        await _unitOfWork.SaveChangesAsync();

        return true;
    }

    public async Task<bool> SaveRemarkAsync(SaveProductionRemarkRequest request)
    {
        await EnsureProductionOrderEditableAsync(request.ProductionOrderId);

        var order = await _unitOfWork.Repository<ProductionOrder>().Query()
            .FirstOrDefaultAsync(p => p.Id == request.ProductionOrderId);

        if (order == null) return false;

        order.Remark = request.Remark;

        _unitOfWork.Repository<ProductionOrder>().Update(order);
        await _unitOfWork.SaveChangesAsync();

        return true;
    }

    public async Task<bool> UpdateDetailsAsync(Guid id, UpdateProductionDetailsRequest request)
    {
        await EnsureProductionOrderEditableAsync(id);

        var order = await _unitOfWork.Repository<ProductionOrder>().Query()
            .FirstOrDefaultAsync(p => p.Id == id);

        if (order == null) return false;

        order.ProductionDate = request.ProductionDate;
        order.KeyDate = request.ProductionDate;
        order.MachineId = request.MachineId;
        order.ShiftId = request.ShiftId;
        order.StartTime = request.StartTime;
        order.EndTime = request.EndTime;
        order.FilmCode = request.FilmCode;
        order.Width = request.Width;
        order.Length = request.Length;
        order.Height = request.Height;
        order.Thickness = request.Thickness;
        order.Color = request.Color;

        _unitOfWork.Repository<ProductionOrder>().Update(order);
        await _unitOfWork.SaveChangesAsync();

        return true;
    }

    public async Task<bool> CreateProductionRecordAsync(Guid productionOrderId, SaveProductionRecordRequest request)
    {
        await EnsureProductionOrderEditableAsync(productionOrderId);

        var order = await _unitOfWork.Repository<ProductionOrder>().Query()
            .Include(p => p.ProductionRecords)
            .FirstOrDefaultAsync(p => p.Id == productionOrderId);

        if (order == null) return false;

        var record = new ProductionRecord
        {
            Id = Guid.NewGuid(),
            ProductionOrderId = productionOrderId,
            LotNo = request.LotNo,
            MaterialCode = request.MaterialCode,
            MaterialProductionDate = request.MaterialProductionDate,
            RollQty = request.RollQty,
            Seq = request.Seq,
            ProductionDate = request.ProductionDate,
            Shift = request.Shift,
            Weight = request.Weight,
            ThicknessBeforeVac = request.ThicknessBeforeVac,
            ThicknessAfterVac = request.ThicknessAfterVac,
            QtyA = request.QtyA,
            QtyB = request.QtyB,
            QtyDefect = request.QtyDefect,
            IsBoxNoHole = request.IsBoxNoHole,
            IsBoxNotFoldable = request.IsBoxNotFoldable,
            IsBrittle = request.IsBrittle,
            IsSoft = request.IsSoft,
            IsUnevenWidth = request.IsUnevenWidth,
            IsWrinkled = request.IsWrinkled,
            IsFoamStuck = request.IsFoamStuck,
            IsColorDefect = request.IsColorDefect,
            IsFilmNotAdhered = request.IsFilmNotAdhered,
            IsFilmWrinkled = request.IsFilmWrinkled,
            IsFilmMisaligned = request.IsFilmMisaligned,
            IsLidClosable = request.IsLidClosable,
            IsForeignObject = request.IsForeignObject,
            DefectRemark = request.DefectRemark,
            CreatedAt = DateTime.UtcNow,
        };

        await _unitOfWork.Repository<ProductionRecord>().AddAsync(record);
        await _unitOfWork.SaveChangesAsync();

        return true;
    }

    public async Task<bool> DeleteProductionRecordAsync(Guid recordId)
    {
        await EnsureProductionRecordEditableAsync(recordId);

        var record = await _unitOfWork.Repository<ProductionRecord>().Query()
            .FirstOrDefaultAsync(r => r.Id == recordId);

        if (record == null) return false;

        var productionOrderId = record.ProductionOrderId;

        _unitOfWork.Repository<ProductionRecord>().Delete(record);
        await _unitOfWork.SaveChangesAsync();

        // ถ้าลบจนไม่เหลือม้วนเลย → เปลี่ยนสถานะ job_order กลับเป็น MAT_ISSUED
        var remainingCount = await _unitOfWork.Repository<ProductionRecord>().Query()
            .CountAsync(r => r.ProductionOrderId == productionOrderId);

        if (remainingCount == 0)
        {
            var order = await _unitOfWork.Repository<ProductionOrder>().Query()
                .FirstOrDefaultAsync(p => p.Id == productionOrderId);

            if (order != null)
            {
                var jobOrder = await _unitOfWork.Repository<JobOrder>().Query()
                    .FirstOrDefaultAsync(j => j.Id == order.JobOrderId);
                if (jobOrder != null)
                {
                    jobOrder.JobStatus = "MAT_ISSUED";
                    _unitOfWork.Repository<JobOrder>().Update(jobOrder);
                    await _unitOfWork.SaveChangesAsync();
                }
            }
        }

        return true;
    }

    public async Task<ProductionOrderDeleteInfoDto?> GetOrderDeleteInfoAsync(Guid orderId)
    {
        var order = await _unitOfWork.Repository<ProductionOrder>().Query()
            .Include(p => p.JobOrder)
            .FirstOrDefaultAsync(p => p.Id == orderId);

        if (order?.JobOrder == null) return null;

        var rollCount = await _unitOfWork.Repository<ProductionRecord>().Query()
            .CountAsync(r => r.ProductionOrderId == orderId);

        // ใช้ขั้นถัดไปหรือยัง (ระดับ job): ตัด / แกะ / เข้าคลัง
        var hasDownstream = await _unitOfWork.Repository<JobOrder>().Query()
            .Where(j => j.Id == order.JobOrderId)
            .Select(j => j.CuttingItems.Any() || j.DemoldItems.Any() || j.GoodsReceiptItems.Any())
            .FirstOrDefaultAsync();

        return new ProductionOrderDeleteInfoDto
        {
            JobNo = order.JobOrder.JobNo,
            StatusCode = order.JobOrder.JobStatus,
            IsCompleted = order.JobOrder.JobStatus == CompletedStatus,
            HasDownstream = hasDownstream,
            RollCount = rollCount,
        };
    }

    public async Task<bool> DeleteProductionOrderAsync(Guid orderId)
    {
        await EnsureProductionOrderEditableAsync(orderId); // บล็อกถ้า COMPLETED

        var order = await _unitOfWork.Repository<ProductionOrder>().Query()
            .FirstOrDefaultAsync(p => p.Id == orderId);

        if (order == null) return false;

        var jobOrderId = order.JobOrderId;

        // ลบม้วน (ProductionRecord) ทั้งหมดของ order นี้ก่อน
        var records = await _unitOfWork.Repository<ProductionRecord>().Query()
            .Where(r => r.ProductionOrderId == orderId)
            .ToListAsync();
        foreach (var rec in records)
            _unitOfWork.Repository<ProductionRecord>().Delete(rec);

        _unitOfWork.Repository<ProductionOrder>().Delete(order);
        await _unitOfWork.SaveChangesAsync();

        // ถ้า job นี้ไม่เหลือ production order แล้ว → revert สถานะกลับเป็น MAT_ISSUED
        var remainingOrders = await _unitOfWork.Repository<ProductionOrder>().Query()
            .CountAsync(p => p.JobOrderId == jobOrderId);

        if (remainingOrders == 0)
        {
            var jobOrder = await _unitOfWork.Repository<JobOrder>().Query()
                .FirstOrDefaultAsync(j => j.Id == jobOrderId);
            if (jobOrder != null && jobOrder.JobStatus != CompletedStatus)
            {
                jobOrder.JobStatus = "MAT_ISSUED";
                _unitOfWork.Repository<JobOrder>().Update(jobOrder);
                await _unitOfWork.SaveChangesAsync();
            }
        }

        return true;
    }

    public async Task<bool> UpdateProductionRecordAsync(Guid recordId, SaveProductionRecordRequest request)
    {
        await EnsureProductionRecordEditableAsync(recordId);

        var record = await _unitOfWork.Repository<ProductionRecord>().Query()
            .FirstOrDefaultAsync(r => r.Id == recordId);

        if (record == null) return false;

        record.LotNo = request.LotNo;
        record.MaterialCode = request.MaterialCode;
        record.MaterialProductionDate = request.MaterialProductionDate;
        record.RollQty = request.RollQty;
        record.Seq = request.Seq;
        record.ProductionDate = request.ProductionDate;
        record.Shift = request.Shift;
        record.Weight = request.Weight;
        record.ThicknessBeforeVac = request.ThicknessBeforeVac;
        record.ThicknessAfterVac = request.ThicknessAfterVac;
        record.QtyA = request.QtyA;
        record.QtyB = request.QtyB;
        record.QtyDefect = request.QtyDefect;
        record.IsBoxNoHole = request.IsBoxNoHole;
        record.IsBoxNotFoldable = request.IsBoxNotFoldable;
        record.IsBrittle = request.IsBrittle;
        record.IsSoft = request.IsSoft;
        record.IsUnevenWidth = request.IsUnevenWidth;
        record.IsWrinkled = request.IsWrinkled;
        record.IsFoamStuck = request.IsFoamStuck;
        record.IsColorDefect = request.IsColorDefect;
        record.IsFilmNotAdhered = request.IsFilmNotAdhered;
        record.IsFilmWrinkled = request.IsFilmWrinkled;
        record.IsFilmMisaligned = request.IsFilmMisaligned;
        record.IsLidClosable = request.IsLidClosable;
        record.IsForeignObject = request.IsForeignObject;
        record.DefectRemark = request.DefectRemark;
        record.UpdatedAt = DateTime.UtcNow;

        _unitOfWork.Repository<ProductionRecord>().Update(record);
        await _unitOfWork.SaveChangesAsync();

        return true;
    }

    public async Task<Guid?> CreateAsync(CreateProductionOrderRequest request)
    {
        var productionDate = request.ProductionDate ?? DateOnly.FromDateTime(DateTime.Today);

        // ตรวจสอบข้อมูลซ้ำ: Job No + วันที่ผลิต + กะผลิต + เครื่องจักร
        var duplicate = await _unitOfWork.Repository<ProductionOrder>().Query()
            .AnyAsync(p =>
                p.JobOrderId == request.JobOrderId &&
                p.ProductionDate == productionDate &&
                p.ShiftId == request.ShiftId &&
                p.MachineId == request.MachineId);

        if (duplicate)
            throw new InvalidOperationException("มีข้อมูลบันทึกขึ้นรูปของ Job No + วันที่ + กะผลิต + เครื่องจักร นี้อยู่แล้ว");

        var startTime = new TimeOnly(7, 0);
        var endTime = new TimeOnly(19, 0);

        // ดึง start_time / end_time จากตาราง shifts
        if (request.ShiftId.HasValue)
        {
            var shift = await _unitOfWork.Repository<Shift>().Query()
                .FirstOrDefaultAsync(s => s.Id == request.ShiftId.Value);
            if (shift != null)
            {
                startTime = shift.StartTime;
                endTime = shift.EndTime;
            }
        }

        // ดึงข้อมูลสินค้าจาก VwProduct ผ่าน product_code ของ job_order
        decimal? width = null, length = null, height = null, thickness = null;
        string? color = null;

        var jobOrder = await _unitOfWork.Repository<JobOrder>().Query()
            .FirstOrDefaultAsync(j => j.Id == request.JobOrderId);
        EnsureJobEditable(jobOrder);

        if (jobOrder != null)
        {
            var product = await _thepvimolDb.VwProducts
                .FirstOrDefaultAsync(p => p.ProductCode == jobOrder.ProductCode);
            if (product != null)
            {
                width     = product.Width != null ? (decimal)product.Width : null;
                length    = product.Length != null ? (decimal)product.Length : null;
                height    = product.Height != null ? (decimal)product.Height : null;
                thickness = product.Thickness != null ? (decimal)product.Thickness : null;
                color     = product.Color;
            }
        }

        var order = new ProductionOrder
        {
            Id             = Guid.NewGuid(),
            JobOrderId     = request.JobOrderId,
            ProductionDate = productionDate,
            KeyDate        = productionDate,
            StartTime      = startTime,
            EndTime        = endTime,
            ShiftId        = request.ShiftId,
            MachineId      = request.MachineId,
            Width          = width,
            Length         = length,
            Height         = height,
            Thickness      = thickness,
            Color          = color,
        };

        await _unitOfWork.Repository<ProductionOrder>().AddAsync(order);

        // อัปเดตสถานะ job_order เป็น IN_PRODUCTION
        if (jobOrder != null && jobOrder.JobStatus != "IN_PRODUCTION")
        {
            jobOrder.JobStatus = "IN_PRODUCTION";
            _unitOfWork.Repository<JobOrder>().Update(jobOrder);
        }

        await _unitOfWork.SaveChangesAsync();

        return order.Id;
    }

    // --- Helper: Map ProductionOrder entity → ProductionOrderDetailDto ---
    private static ProductionOrderDetailDto MapToDetailDto(ProductionOrder order, string mode)
    {
        return new ProductionOrderDetailDto
        {
            Id             = order.Id,
            JobOrderId     = order.JobOrderId,
            JobNo          = order.JobOrder?.JobNo ?? "",
            ProductCode    = order.JobOrder?.ProductCode ?? "",
            ProductName    = order.JobOrder?.ProductName,
            StatusCode     = order.JobOrder?.JobStatus ?? "",
            StatusName     = order.JobOrder?.JobStatusNavigation?.StatusName ?? order.JobOrder?.JobStatus ?? "",
            MachineId      = order.MachineId,
            MachineCode    = order.Machine?.MachineCode ?? "",
            MachineName    = order.Machine?.MachineName ?? order.Machine?.MachineCode ?? "",
            ProductionDate = order.ProductionDate,
            StartTime      = order.StartTime,
            EndTime        = order.EndTime,
            ShiftId        = order.ShiftId,
            Shift          = order.Shift?.Name,
            Width          = order.Width,
            Length         = order.Length,
            Height         = order.Height,
            Thickness      = order.Thickness,
            Color          = order.Color,
            FilmCode       = order.FilmCode,
            Remark         = order.Remark,
            OrderQty       = (int)(order.JobOrder?.OrderQty ?? 0),
            MaterialCode   = order.JobOrder?.MaterialCode,
            Mode           = mode,
            Records = order.ProductionRecords
                .OrderBy(r => r.Seq)
                .Select(r => new ProductionRecordDto
                {
                    Id                 = r.Id,
                    Seq                = r.Seq,
                    LotNo              = r.LotNo,
                    MaterialCode       = r.MaterialCode,
                    MaterialProductionDate = r.MaterialProductionDate,
                    RollQty            = r.RollQty,
                    ProductionDate     = r.ProductionDate,
                    Shift              = r.Shift,
                    Weight             = r.Weight,
                    ThicknessBeforeVac = r.ThicknessBeforeVac,
                    ThicknessAfterVac  = r.ThicknessAfterVac,
                    QtyA               = r.QtyA,
                    QtyB               = r.QtyB,
                    QtyDefect          = r.QtyDefect,
                    IsDemoldCompleted  = r.IsDemoldCompleted,
                    IsBoxNoHole        = r.IsBoxNoHole,
                    IsBoxNotFoldable   = r.IsBoxNotFoldable,
                    IsBrittle          = r.IsBrittle,
                    IsSoft             = r.IsSoft,
                    IsUnevenWidth      = r.IsUnevenWidth,
                    IsWrinkled         = r.IsWrinkled,
                    IsFoamStuck        = r.IsFoamStuck,
                    IsColorDefect      = r.IsColorDefect,
                    IsFilmNotAdhered   = r.IsFilmNotAdhered,
                    IsFilmWrinkled     = r.IsFilmWrinkled,
                    IsFilmMisaligned   = r.IsFilmMisaligned,
                    IsLidClosable      = r.IsLidClosable,
                    IsForeignObject    = r.IsForeignObject,
                    DefectRemark       = r.DefectRemark,
                    CreatedBy          = r.CreatedBy,
                    CreatedAt          = r.CreatedAt,
                    UpdatedBy          = r.UpdatedBy,
                    UpdatedAt          = r.UpdatedAt,
                }).ToList(),
            RollHeights = order.ProductionRollHeights
                .OrderBy(h => h.IndexNo)
                .Select(h => new ProductionRollHeightDto
                {
                    Id      = h.Id,
                    IndexNo = h.IndexNo,
                    Height  = h.Height,
                }).ToList(),
        };
    }
}
