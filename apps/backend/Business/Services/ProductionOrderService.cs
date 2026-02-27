using Microsoft.EntityFrameworkCore;
using TPCS.Api.Business.Interfaces;
using TPCS.Api.DataAccess.Entities;
using TPCS.Api.DataAccess.Repositories.Interfaces;
using TPCS.Api.DTOs.Common;
using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Services;

public class ProductionOrderService : IProductionOrderService
{
    private readonly IUnitOfWork _unitOfWork;

    public ProductionOrderService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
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
            query = query.Where(p => p.Machine.MachineCode.Contains(filter.MachineCode));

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
                JobNo = p.JobOrder != null ? p.JobOrder.JobNo : "",
                ProductCode = p.JobOrder != null ? p.JobOrder.ProductCode : "",
                MachineId = p.MachineId,
                MachineCode = p.Machine.MachineCode,
                MachineName = p.Machine.MachineName ?? p.Machine.MachineCode,
                ProductionDate = p.ProductionDate,
                StartTime = p.StartTime,
                EndTime = p.EndTime,
                ShiftId = p.ShiftId,
                Shift = p.Shift != null ? p.Shift.Name : null,
                Color = p.Color,
                FilmCode = p.FilmCode,
                Remark = p.Remark,
            })
            .ToListAsync();

        return new PaginatedResult<ProductionOrderListDto>(items, totalCount, filter.Page, filter.PageSize);
    }

    public async Task<ProductionOrderDetailDto?> GetByIdAsync(Guid id)
    {
        var order = await _unitOfWork.Repository<ProductionOrder>().Query()
            .Include(p => p.JobOrder)
            .Include(p => p.Machine)
            .Include(p => p.Shift)
            .Include(p => p.ProductionRecords)
            .Include(p => p.ProductionRollHeights)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (order == null) return null;

        return MapToDetailDto(order, "edit");
    }

    public async Task<ProductionOrderDetailDto?> GetByJobOrderIdAsync(Guid jobOrderId)
    {
        // 1. ค้นหา production_order ที่ผูกกับ job_order นี้
        var existingOrder = await _unitOfWork.Repository<ProductionOrder>().Query()
            .Include(p => p.JobOrder)
            .Include(p => p.Machine)
            .Include(p => p.Shift)
            .Include(p => p.ProductionRecords)
            .Include(p => p.ProductionRollHeights)
            .FirstOrDefaultAsync(p => p.JobOrderId == jobOrderId);

        // 2. ถ้ามี production_order → mode = "edit"
        if (existingOrder != null)
        {
            return MapToDetailDto(existingOrder, "edit");
        }

        // 3. ถ้ายังไม่มี production_order → mode = "create" ดึงข้อมูลจาก job_order
        var jobOrder = await _unitOfWork.Repository<JobOrder>().Query()
            .FirstOrDefaultAsync(j => j.Id == jobOrderId);

        if (jobOrder == null) return null;

        return new ProductionOrderDetailDto
        {
            Id             = Guid.Empty,
            JobOrderId     = jobOrder.Id,
            JobNo          = jobOrder.JobNo,
            ProductCode    = jobOrder.ProductCode,
            ProductName    = jobOrder.ProductName,
            MachineId      = 0,
            MachineCode    = "",
            MachineName    = "",
            ProductionDate = DateOnly.FromDateTime(DateTime.Today),
            StartTime      = new TimeOnly(7, 0),
            EndTime        = new TimeOnly(19, 0),
            ShiftId        = null,
            Shift          = null,
            Width          = null,
            Length         = null,
            Height         = null,
            Thickness      = null,
            Color          = null,
            FilmCode       = null,
            Remark         = null,
            OrderQty       = (int)jobOrder.OrderQty,
            Mode           = "create",
            Records        = [],
            RollHeights    = [],
        };
    }

    public async Task<bool> SaveRollHeightsAsync(SaveProductionRollHeightRequest request)
    {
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
        var order = await _unitOfWork.Repository<ProductionOrder>().Query()
            .FirstOrDefaultAsync(p => p.Id == productionOrderId);

        if (order == null) return false;

        var record = new ProductionRecord
        {
            Id = Guid.NewGuid(),
            ProductionOrderId = productionOrderId,
            LotNo = request.LotNo,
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

    public async Task<bool> UpdateProductionRecordAsync(Guid recordId, SaveProductionRecordRequest request)
    {
        var record = await _unitOfWork.Repository<ProductionRecord>().Query()
            .FirstOrDefaultAsync(r => r.Id == recordId);

        if (record == null) return false;

        record.LotNo = request.LotNo;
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
        var today = DateOnly.FromDateTime(DateTime.Today);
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

        var order = new ProductionOrder
        {
            Id = Guid.NewGuid(),
            JobOrderId = request.JobOrderId,
            ProductionDate = today,
            KeyDate = today,
            StartTime = startTime,
            EndTime = endTime,
            ShiftId = request.ShiftId,
            MachineId = request.MachineId,
        };

        await _unitOfWork.Repository<ProductionOrder>().AddAsync(order);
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
            MachineId      = order.MachineId,
            MachineCode    = order.Machine.MachineCode,
            MachineName    = order.Machine.MachineName ?? order.Machine.MachineCode,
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
            Mode           = mode,
            Records = order.ProductionRecords
                .OrderBy(r => r.Seq)
                .Select(r => new ProductionRecordDto
                {
                    Id                 = r.Id,
                    Seq                = r.Seq,
                    LotNo              = r.LotNo,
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
