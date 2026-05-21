using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using TPCS.Api.DataAccess.Entities;

namespace TPCS.Api.DataAccess.Context;

public partial class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<AppModule> AppModules { get; set; }

    public virtual DbSet<AppRole> AppRoles { get; set; }

    public virtual DbSet<AppRoleModule> AppRoleModules { get; set; }

    public virtual DbSet<AppUser> AppUsers { get; set; }

    public virtual DbSet<AppUserSession> AppUserSessions { get; set; }

    public virtual DbSet<Cutting> Cuttings { get; set; }

    public virtual DbSet<CuttingItem> CuttingItems { get; set; }

    public virtual DbSet<CuttingStaff> CuttingStaffs { get; set; }

    public virtual DbSet<Demold> Demolds { get; set; }

    public virtual DbSet<DemoldItem> DemoldItems { get; set; }

    public virtual DbSet<DemoldStaff> DemoldStaffs { get; set; }

    public virtual DbSet<GoodsReceipt> GoodsReceipts { get; set; }

    public virtual DbSet<GoodsReceiptItem> GoodsReceiptItems { get; set; }

    public virtual DbSet<GoodsReceiptSlot> GoodsReceiptSlots { get; set; }

    public virtual DbSet<ItemPackSize> ItemPackSizes { get; set; }

    public virtual DbSet<JobOrder> JobOrders { get; set; }

    public virtual DbSet<JobStatus> JobStatuses { get; set; }

    public virtual DbSet<Machine> Machines { get; set; }

    public virtual DbSet<MaterialRequisition> MaterialRequisitions { get; set; }

    public virtual DbSet<ProductionOrder> ProductionOrders { get; set; }

    public virtual DbSet<ProductionRecord> ProductionRecords { get; set; }

    public virtual DbSet<ProductionRollHeight> ProductionRollHeights { get; set; }

    public virtual DbSet<Shift> Shifts { get; set; }

    public virtual DbSet<Staff> Staff { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder
            .UseCollation("utf8mb4_unicode_ci")
            .HasCharSet("utf8mb4");

        modelBuilder.Entity<AppModule>(entity =>
        {
            entity.HasKey(e => e.Code).HasName("PRIMARY");

            entity.ToTable("app_module");

            entity.Property(e => e.Code)
                .HasMaxLength(30)
                .HasColumnName("code");
            entity.Property(e => e.AuthCode)
                .HasMaxLength(45)
                .HasColumnName("auth_code");
            entity.Property(e => e.Icon)
                .HasMaxLength(100)
                .HasColumnName("icon");
            entity.Property(e => e.ModuleType)
                .HasMaxLength(45)
                .HasColumnName("module_type");
            entity.Property(e => e.ParentId)
                .HasMaxLength(30)
                .HasColumnName("parent_id");
            entity.Property(e => e.Path)
                .HasMaxLength(145)
                .HasColumnName("path");
            entity.Property(e => e.Sort).HasColumnName("sort");
            entity.Property(e => e.SubTitle)
                .HasMaxLength(100)
                .HasColumnName("sub_title");
            entity.Property(e => e.Title)
                .HasMaxLength(100)
                .HasColumnName("title");
        });

        modelBuilder.Entity<AppRole>(entity =>
        {
            entity.HasKey(e => e.Code).HasName("PRIMARY");

            entity.ToTable("app_role");

            entity.Property(e => e.Code)
                .HasMaxLength(30)
                .HasColumnName("code");
            entity.Property(e => e.Description)
                .HasMaxLength(45)
                .HasColumnName("description");
        });

        modelBuilder.Entity<AppRoleModule>(entity =>
        {
            entity.HasKey(e => new { e.AppRoleCode, e.AppModuleCode })
                .HasName("PRIMARY")
                .HasAnnotation("MySql:IndexPrefixLength", new[] { 0, 0 });

            entity.ToTable("app_role_module");

            entity.HasIndex(e => e.AppModuleCode, "fk_commu_role_module_commu_module1_idx");

            entity.HasIndex(e => e.AppRoleCode, "fk_commu_role_module_commu_role1_idx");

            entity.Property(e => e.AppRoleCode)
                .HasMaxLength(30)
                .HasColumnName("app_role_code");
            entity.Property(e => e.AppModuleCode)
                .HasMaxLength(30)
                .HasColumnName("app_module_code");
            entity.Property(e => e.IsAccess).HasColumnName("is_access");
            entity.Property(e => e.IsCreate).HasColumnName("is_create");
            entity.Property(e => e.IsDelete).HasColumnName("is_delete");
            entity.Property(e => e.IsEdit).HasColumnName("is_edit");
            entity.Property(e => e.IsView).HasColumnName("is_view");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(45)
                .HasColumnName("updated_by");

            entity.HasOne(d => d.AppModuleCodeNavigation).WithMany(p => p.AppRoleModules)
                .HasForeignKey(d => d.AppModuleCode)
                .HasConstraintName("fk_commu_role_module_commu_module1");

            entity.HasOne(d => d.AppRoleCodeNavigation).WithMany(p => p.AppRoleModules)
                .HasForeignKey(d => d.AppRoleCode)
                .HasConstraintName("fk_commu_role_module_commu_role1");
        });

        modelBuilder.Entity<AppUser>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("app_user");

            entity.HasIndex(e => e.AppRoleCode, "fk_app_user_app_role1_idx");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AppRoleCode)
                .HasMaxLength(30)
                .HasColumnName("app_role_code");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(45)
                .HasColumnName("created_by");
            entity.Property(e => e.Email)
                .HasMaxLength(120)
                .HasColumnName("email");
            entity.Property(e => e.Fname)
                .HasMaxLength(80)
                .HasColumnName("fname");
            entity.Property(e => e.IsActive).HasColumnName("is_active");
            entity.Property(e => e.IsForceChangePwd).HasColumnName("is_force_change_pwd");
            entity.Property(e => e.IsVerifyEmail).HasColumnName("is_verify_email");
            entity.Property(e => e.LastChangePwd)
                .HasColumnType("datetime")
                .HasColumnName("last_change_pwd");
            entity.Property(e => e.LastLogin)
                .HasColumnType("datetime")
                .HasColumnName("last_login");
            entity.Property(e => e.Lname)
                .HasMaxLength(80)
                .HasColumnName("lname");
            entity.Property(e => e.LoginAttemptCount).HasColumnName("login_attempt_count");
            entity.Property(e => e.PasswordHash).HasColumnName("password_hash");
            entity.Property(e => e.PasswordSalt).HasColumnName("password_salt");
            entity.Property(e => e.Phone)
                .HasMaxLength(45)
                .HasColumnName("phone");
            entity.Property(e => e.PwdExpireAt)
                .HasColumnType("datetime")
                .HasColumnName("pwd_expire_at");
            entity.Property(e => e.Title)
                .HasMaxLength(45)
                .HasColumnName("title");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(45)
                .HasColumnName("updated_by");
            entity.Property(e => e.Username)
                .HasMaxLength(100)
                .HasColumnName("username");

            entity.HasOne(d => d.AppRoleCodeNavigation).WithMany(p => p.AppUsers)
                .HasForeignKey(d => d.AppRoleCode)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_app_user_app_role1");
        });

        modelBuilder.Entity<AppUserSession>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("app_user_session");

            entity.HasIndex(e => e.UserId, "fk_app_user_session_user_idx");

            entity.HasIndex(e => e.Jti, "idx_jti");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.DeviceInfo)
                .HasMaxLength(255)
                .HasColumnName("device_info");
            entity.Property(e => e.IpAddress)
                .HasMaxLength(45)
                .HasColumnName("ip_address");
            entity.Property(e => e.IsActive)
                .IsRequired()
                .HasDefaultValueSql("'1'")
                .HasColumnName("is_active");
            entity.Property(e => e.Jti)
                .HasMaxLength(100)
                .HasColumnName("jti");
            entity.Property(e => e.LastActivityAt)
                .HasColumnType("datetime")
                .HasColumnName("last_activity_at");
            entity.Property(e => e.UserId).HasColumnName("user_id");

            entity.HasOne(d => d.User).WithMany(p => p.AppUserSessions)
                .HasForeignKey(d => d.UserId)
                .HasConstraintName("fk_app_user_session_user");
        });

        modelBuilder.Entity<Cutting>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("cutting");

            entity.HasIndex(e => e.ShiftId, "fk_cutting_shift");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
            entity.Property(e => e.CuttingDate).HasColumnName("cutting_date");
            entity.Property(e => e.EndTime)
                .HasColumnType("time")
                .HasColumnName("end_time");
            entity.Property(e => e.Remark)
                .HasColumnType("text")
                .HasColumnName("remark");
            entity.Property(e => e.ShiftId).HasColumnName("shift_id");
            entity.Property(e => e.StartTime)
                .HasColumnType("time")
                .HasColumnName("start_time");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(100)
                .HasColumnName("updated_by");

            entity.HasOne(d => d.Shift).WithMany(p => p.Cuttings)
                .HasForeignKey(d => d.ShiftId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_cutting_shift");
        });

        modelBuilder.Entity<CuttingItem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("cutting_item");

            entity.HasIndex(e => e.CuttingId, "fk_cutting_item_cutting");

            entity.HasIndex(e => e.JobOrderId, "fk_cutting_item_job");

            entity.HasIndex(e => e.MachineCode, "fk_cutting_item_machine");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
            entity.Property(e => e.CuttingId).HasColumnName("cutting_id");
            entity.Property(e => e.JobNo)
                .HasMaxLength(20)
                .HasColumnName("job_no");
            entity.Property(e => e.JobOrderId).HasColumnName("job_order_id");
            entity.Property(e => e.MachineCode)
                .HasMaxLength(20)
                .HasColumnName("machine_code");
            entity.Property(e => e.ProductCode)
                .HasMaxLength(50)
                .HasColumnName("product_code");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(100)
                .HasColumnName("updated_by");

            entity.HasOne(d => d.Cutting).WithMany(p => p.CuttingItems)
                .HasForeignKey(d => d.CuttingId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_cutting_item_cutting");

            entity.HasOne(d => d.JobOrder).WithMany(p => p.CuttingItems)
                .HasForeignKey(d => d.JobOrderId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_cutting_item_job");

            entity.HasOne(d => d.MachineCodeNavigation).WithMany(p => p.CuttingItems)
                .HasPrincipalKey(p => p.MachineCode)
                .HasForeignKey(d => d.MachineCode)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_cutting_item_machine");
        });

        modelBuilder.Entity<CuttingStaff>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("cutting_staff");

            entity.HasIndex(e => e.CuttingId, "fk_cutting_staff_cutting");

            entity.HasIndex(e => e.CuttingItemId, "fk_cutting_staff_item");

            entity.HasIndex(e => e.StaffId, "fk_cutting_staff_staff");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
            entity.Property(e => e.CuttingId).HasColumnName("cutting_id");
            entity.Property(e => e.CuttingItemId).HasColumnName("cutting_item_id");
            entity.Property(e => e.QtyA).HasColumnName("qty_a");
            entity.Property(e => e.QtyB).HasColumnName("qty_b");
            entity.Property(e => e.QtySum).HasColumnName("qty_sum");
            entity.Property(e => e.StaffId).HasColumnName("staff_id");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(100)
                .HasColumnName("updated_by");

            entity.HasOne(d => d.Cutting).WithMany(p => p.CuttingStaffs)
                .HasForeignKey(d => d.CuttingId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_cutting_staff_cutting");

            entity.HasOne(d => d.CuttingItem).WithMany(p => p.CuttingStaffs)
                .HasForeignKey(d => d.CuttingItemId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_cutting_staff_item");

            entity.HasOne(d => d.Staff).WithMany(p => p.CuttingStaffs)
                .HasForeignKey(d => d.StaffId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_cutting_staff_staff");
        });

        modelBuilder.Entity<Demold>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("demold");

            entity.HasIndex(e => e.ShiftId, "fk_demold_shift");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
            entity.Property(e => e.DemoldDate).HasColumnName("demold_date");
            entity.Property(e => e.EndTime)
                .HasColumnType("time")
                .HasColumnName("end_time");
            entity.Property(e => e.Remark)
                .HasColumnType("text")
                .HasColumnName("remark");
            entity.Property(e => e.ShiftId).HasColumnName("shift_id");
            entity.Property(e => e.StartTime)
                .HasColumnType("time")
                .HasColumnName("start_time");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(100)
                .HasColumnName("updated_by");

            entity.HasOne(d => d.Shift).WithMany(p => p.Demolds)
                .HasForeignKey(d => d.ShiftId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_demold_shift");
        });

        modelBuilder.Entity<DemoldItem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("demold_item");

            entity.HasIndex(e => e.DemoldId, "fk_demold_item_demold");

            entity.HasIndex(e => e.JobOrderId, "fk_demold_item_job");

            entity.HasIndex(e => e.PackSizeId, "fk_demold_item_pack_size");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
            entity.Property(e => e.DemoldId).HasColumnName("demold_id");
            entity.Property(e => e.JobNo)
                .HasMaxLength(20)
                .HasColumnName("job_no");
            entity.Property(e => e.JobOrderId).HasColumnName("job_order_id");
            entity.Property(e => e.PackSizeAmount).HasColumnName("pack_size_amount");
            entity.Property(e => e.PackSizeId).HasColumnName("pack_size_id");
            entity.Property(e => e.ProductCode)
                .HasMaxLength(50)
                .HasColumnName("product_code");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(100)
                .HasColumnName("updated_by");

            entity.HasOne(d => d.Demold).WithMany(p => p.DemoldItems)
                .HasForeignKey(d => d.DemoldId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_demold_item_demold");

            entity.HasOne(d => d.JobOrder).WithMany(p => p.DemoldItems)
                .HasForeignKey(d => d.JobOrderId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_demold_item_job");

            entity.HasOne(d => d.PackSize).WithMany(p => p.DemoldItems)
                .HasForeignKey(d => d.PackSizeId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_demold_item_pack_size");
        });

        modelBuilder.Entity<DemoldStaff>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("demold_staff");

            entity.HasIndex(e => e.DemoldId, "fk_demold_staff_demold");

            entity.HasIndex(e => e.DemoldItemId, "fk_demold_staff_item");

            entity.HasIndex(e => e.StaffId, "fk_demold_staff_staff");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
            entity.Property(e => e.DemoldId).HasColumnName("demold_id");
            entity.Property(e => e.DemoldItemId).HasColumnName("demold_item_id");
            entity.Property(e => e.QtyA).HasColumnName("qty_a");
            entity.Property(e => e.QtyB).HasColumnName("qty_b");
            entity.Property(e => e.QtySum).HasColumnName("qty_sum");
            entity.Property(e => e.StaffId).HasColumnName("staff_id");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(100)
                .HasColumnName("updated_by");

            entity.HasOne(d => d.Demold).WithMany(p => p.DemoldStaffs)
                .HasForeignKey(d => d.DemoldId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_demold_staff_demold");

            entity.HasOne(d => d.DemoldItem).WithMany(p => p.DemoldStaffs)
                .HasForeignKey(d => d.DemoldItemId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_demold_staff_item");

            entity.HasOne(d => d.Staff).WithMany(p => p.DemoldStaffs)
                .HasForeignKey(d => d.StaffId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_demold_staff_staff");
        });

        modelBuilder.Entity<GoodsReceipt>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("goods_receipt");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
            entity.Property(e => e.ReceiptDate).HasColumnName("receipt_date");
            entity.Property(e => e.Remark)
                .HasColumnType("text")
                .HasColumnName("remark");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(100)
                .HasColumnName("updated_by");
        });

        modelBuilder.Entity<GoodsReceiptItem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("goods_receipt_item");

            entity.HasIndex(e => e.JobOrderId, "fk_gr_item_job_order");

            entity.HasIndex(e => e.ItemPackId, "fk_gr_item_pack_size");

            entity.HasIndex(e => e.GoodsReceiptId, "fk_gr_item_receipt");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
            entity.Property(e => e.GoodsReceiptId).HasColumnName("goods_receipt_id");
            entity.Property(e => e.ItemPackId).HasColumnName("item_pack_id");
            entity.Property(e => e.JobOrderId).HasColumnName("job_order_id");
            entity.Property(e => e.Location)
                .HasMaxLength(50)
                .HasColumnName("location");
            entity.Property(e => e.PieceQty).HasColumnName("piece_qty");
            entity.Property(e => e.ProductCode)
                .HasMaxLength(50)
                .HasColumnName("product_code");
            entity.Property(e => e.QtyPerBox).HasColumnName("qty_per_box");
            entity.Property(e => e.RemainderQty).HasColumnName("remainder_qty");
            entity.Property(e => e.Remark)
                .HasColumnType("text")
                .HasColumnName("remark");
            entity.Property(e => e.TotalQty).HasColumnName("total_qty");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(100)
                .HasColumnName("updated_by");

            entity.HasOne(d => d.GoodsReceipt).WithMany(p => p.GoodsReceiptItems)
                .HasForeignKey(d => d.GoodsReceiptId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_gr_item_receipt");

            entity.HasOne(d => d.ItemPack).WithMany(p => p.GoodsReceiptItems)
                .HasForeignKey(d => d.ItemPackId)
                .HasConstraintName("fk_gr_item_pack_size");

            entity.HasOne(d => d.JobOrder).WithMany(p => p.GoodsReceiptItems)
                .HasForeignKey(d => d.JobOrderId)
                .HasConstraintName("fk_gr_item_job_order");
        });

        modelBuilder.Entity<GoodsReceiptSlot>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("goods_receipt_slot");

            entity.HasIndex(e => e.GoodsReceiptItemId, "fk_gr_slot_item");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.GoodsReceiptItemId).HasColumnName("goods_receipt_item_id");
            entity.Property(e => e.Qty).HasColumnName("qty");
            entity.Property(e => e.SlotNo).HasColumnName("slot_no");

            entity.HasOne(d => d.GoodsReceiptItem).WithMany(p => p.GoodsReceiptSlots)
                .HasForeignKey(d => d.GoodsReceiptItemId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_gr_slot_item");
        });

        modelBuilder.Entity<ItemPackSize>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("item_pack_size");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Amount).HasColumnName("amount");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
            entity.Property(e => e.Description)
                .HasMaxLength(255)
                .HasColumnName("description");
            entity.Property(e => e.IsActive)
                .HasDefaultValueSql("'1'")
                .HasColumnName("is_active");
            entity.Property(e => e.PackAmount).HasColumnName("pack_amount");
            entity.Property(e => e.PackSizeCode)
                .HasMaxLength(50)
                .HasColumnName("pack_size_code");
            entity.Property(e => e.PackSizeDesc)
                .HasMaxLength(100)
                .HasColumnName("pack_size_desc");
            entity.Property(e => e.ProductCode)
                .HasMaxLength(50)
                .HasColumnName("product_code");
            entity.Property(e => e.UpdatedAt)
                .ValueGeneratedOnAddOrUpdate()
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(100)
                .HasColumnName("updated_by");
        });

        modelBuilder.Entity<JobOrder>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("job_order");

            entity.HasIndex(e => e.JobStatus, "fk_job_order_status");

            entity.HasIndex(e => e.JobNo, "job_no").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
            entity.Property(e => e.IsCancelled).HasColumnName("is_cancelled");
            entity.Property(e => e.JobId).HasColumnName("job_id");
            entity.Property(e => e.JobNo)
                .HasMaxLength(20)
                .HasColumnName("job_no");
            entity.Property(e => e.JobStatus)
                .HasMaxLength(20)
                .HasColumnName("job_status");
            entity.Property(e => e.MaterialCode)
                .HasMaxLength(50)
                .HasColumnName("material_code");
            entity.Property(e => e.OrderDate).HasColumnName("order_date");
            entity.Property(e => e.OrderQty)
                .HasPrecision(10, 2)
                .HasColumnName("order_qty");
            entity.Property(e => e.ProductCode)
                .HasMaxLength(50)
                .HasColumnName("product_code");
            entity.Property(e => e.ProductName)
                .HasMaxLength(200)
                .HasColumnName("product_name");
            entity.Property(e => e.Remark)
                .HasColumnType("text")
                .HasColumnName("remark");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(100)
                .HasColumnName("updated_by");

            entity.HasOne(d => d.JobStatusNavigation).WithMany(p => p.JobOrders)
                .HasForeignKey(d => d.JobStatus)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_job_order_status");
        });

        modelBuilder.Entity<JobStatus>(entity =>
        {
            entity.HasKey(e => e.StatusCode).HasName("PRIMARY");

            entity.ToTable("job_status");

            entity.Property(e => e.StatusCode)
                .HasMaxLength(20)
                .HasColumnName("status_code");
            entity.Property(e => e.DisplayOrder).HasColumnName("display_order");
            entity.Property(e => e.IsActive)
                .IsRequired()
                .HasDefaultValueSql("'1'")
                .HasColumnName("is_active");
            entity.Property(e => e.StatusName)
                .HasMaxLength(50)
                .HasColumnName("status_name");
        });

        modelBuilder.Entity<Machine>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("machine");

            entity.HasIndex(e => e.MachineCode, "uk_machine_code").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
            entity.Property(e => e.Description)
                .HasMaxLength(255)
                .HasColumnName("description");
            entity.Property(e => e.IsActive)
                .HasDefaultValueSql("'1'")
                .HasColumnName("is_active");
            entity.Property(e => e.MachineCode)
                .HasMaxLength(20)
                .HasColumnName("machine_code");
            entity.Property(e => e.MachineName)
                .HasMaxLength(100)
                .HasColumnName("machine_name");
            entity.Property(e => e.MachineType)
                .HasMaxLength(100)
                .HasColumnName("machine_type");
            entity.Property(e => e.UpdatedAt)
                .ValueGeneratedOnAddOrUpdate()
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(100)
                .HasColumnName("updated_by");
        });

        modelBuilder.Entity<MaterialRequisition>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("material_requisition");

            entity.HasIndex(e => e.JobOrderId, "fk_mat_req_job");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Amount)
                .HasPrecision(10, 2)
                .HasColumnName("amount");
            entity.Property(e => e.JobNo)
                .HasMaxLength(20)
                .HasColumnName("job_no");
            entity.Property(e => e.JobOrderId).HasColumnName("job_order_id");
            entity.Property(e => e.LocationCode)
                .HasMaxLength(50)
                .HasColumnName("location_code");
            entity.Property(e => e.LotNo)
                .HasMaxLength(50)
                .HasColumnName("lot_no");
            entity.Property(e => e.MaterialCode)
                .HasMaxLength(50)
                .HasColumnName("material_code");
            entity.Property(e => e.MaterialName)
                .HasMaxLength(200)
                .HasColumnName("material_name");
            entity.Property(e => e.ProductCode)
                .HasMaxLength(50)
                .HasColumnName("product_code");
            entity.Property(e => e.ProductionDate).HasColumnName("production_date");
            entity.Property(e => e.RequisitionDate).HasColumnName("requisition_date");
            entity.Property(e => e.Remark)
                .HasColumnType("text")
                .HasColumnName("remark");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(45)
                .HasColumnName("created_by");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(45)
                .HasColumnName("updated_by");

            entity.HasOne(d => d.JobOrder).WithMany(p => p.MaterialRequisitions)
                .HasForeignKey(d => d.JobOrderId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_mat_req_job");
        });

        modelBuilder.Entity<ProductionOrder>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("production_order");

            entity.HasIndex(e => e.JobOrderId, "fk_prod_order_job");

            entity.HasIndex(e => e.MachineId, "fk_prod_order_machine_id");

            entity.HasIndex(e => e.ShiftId, "fk_prod_order_shift");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Color)
                .HasMaxLength(50)
                .HasColumnName("color");
            entity.Property(e => e.EndTime)
                .HasColumnType("time")
                .HasColumnName("end_time");
            entity.Property(e => e.FilmCode)
                .HasMaxLength(50)
                .HasColumnName("film_code");
            entity.Property(e => e.Height)
                .HasPrecision(10, 2)
                .HasColumnName("height");
            entity.Property(e => e.JobOrderId).HasColumnName("job_order_id");
            entity.Property(e => e.KeyDate).HasColumnName("key_date");
            entity.Property(e => e.Length)
                .HasPrecision(10, 2)
                .HasColumnName("length");
            entity.Property(e => e.MachineId).HasColumnName("machine_id");
            entity.Property(e => e.ProductionDate).HasColumnName("production_date");
            entity.Property(e => e.Remark)
                .HasColumnType("text")
                .HasColumnName("remark");
            entity.Property(e => e.ShiftId).HasColumnName("shift_id");
            entity.Property(e => e.StartTime)
                .HasColumnType("time")
                .HasColumnName("start_time");
            entity.Property(e => e.Thickness)
                .HasPrecision(10, 2)
                .HasColumnName("thickness");
            entity.Property(e => e.Width)
                .HasPrecision(10, 2)
                .HasColumnName("width");

            entity.HasOne(d => d.JobOrder).WithMany(p => p.ProductionOrders)
                .HasForeignKey(d => d.JobOrderId)
                .HasConstraintName("fk_prod_order_job");

            entity.HasOne(d => d.Machine).WithMany(p => p.ProductionOrders)
                .HasForeignKey(d => d.MachineId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_prod_order_machine_id");

            entity.HasOne(d => d.Shift).WithMany(p => p.ProductionOrders)
                .HasForeignKey(d => d.ShiftId)
                .HasConstraintName("fk_prod_order_shift");
        });

        modelBuilder.Entity<ProductionRecord>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("production_record");

            entity.HasIndex(e => e.ProductionOrderId, "fk_prod_record_order");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
            entity.Property(e => e.DefectRemark)
                .HasColumnType("text")
                .HasColumnName("defect_remark");
            entity.Property(e => e.IsBoxNoHole).HasColumnName("is_box_no_hole");
            entity.Property(e => e.IsBoxNotFoldable).HasColumnName("is_box_not_foldable");
            entity.Property(e => e.IsBrittle).HasColumnName("is_brittle");
            entity.Property(e => e.IsColorDefect).HasColumnName("is_color_defect");
            entity.Property(e => e.IsDemoldCompleted).HasColumnName("is_demold_completed");
            entity.Property(e => e.IsFilmMisaligned).HasColumnName("is_film_misaligned");
            entity.Property(e => e.IsFilmNotAdhered).HasColumnName("is_film_not_adhered");
            entity.Property(e => e.IsFilmWrinkled).HasColumnName("is_film_wrinkled");
            entity.Property(e => e.IsFoamStuck).HasColumnName("is_foam_stuck");
            entity.Property(e => e.IsForeignObject).HasColumnName("is_foreign_object");
            entity.Property(e => e.IsLidClosable).HasColumnName("is_lid_closable");
            entity.Property(e => e.IsSoft).HasColumnName("is_soft");
            entity.Property(e => e.IsUnevenWidth).HasColumnName("is_uneven_width");
            entity.Property(e => e.IsWrinkled).HasColumnName("is_wrinkled");
            entity.Property(e => e.LotNo)
                .HasMaxLength(50)
                .HasColumnName("lot_no");
            entity.Property(e => e.MaterialCode)
                .HasMaxLength(50)
                .HasColumnName("material_code");
            entity.Property(e => e.MaterialProductionDate).HasColumnName("material_production_date");
            entity.Property(e => e.ProductionDate).HasColumnName("production_date");
            entity.Property(e => e.ProductionOrderId).HasColumnName("production_order_id");
            entity.Property(e => e.QtyA).HasColumnName("qty_a");
            entity.Property(e => e.QtyB).HasColumnName("qty_b");
            entity.Property(e => e.QtyDefect).HasColumnName("qty_defect");
            entity.Property(e => e.RollQty)
                .HasPrecision(10, 2)
                .HasColumnName("roll_qty");
            entity.Property(e => e.Seq).HasColumnName("seq");
            entity.Property(e => e.Shift)
                .HasMaxLength(20)
                .HasColumnName("shift");
            entity.Property(e => e.ThicknessAfterVac)
                .HasPrecision(10, 2)
                .HasColumnName("thickness_after_vac");
            entity.Property(e => e.ThicknessBeforeVac)
                .HasPrecision(10, 2)
                .HasColumnName("thickness_before_vac");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(100)
                .HasColumnName("updated_by");
            entity.Property(e => e.Weight)
                .HasPrecision(10, 2)
                .HasColumnName("weight");

            entity.HasOne(d => d.ProductionOrder).WithMany(p => p.ProductionRecords)
                .HasForeignKey(d => d.ProductionOrderId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_prod_record_order");
        });

        modelBuilder.Entity<ProductionRollHeight>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("production_roll_height");

            entity.HasIndex(e => e.ProductionOrderId, "fk_roll_height_order");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Height)
                .HasPrecision(10, 2)
                .HasColumnName("height");
            entity.Property(e => e.IndexNo).HasColumnName("index_no");
            entity.Property(e => e.ProductionOrderId).HasColumnName("production_order_id");

            entity.HasOne(d => d.ProductionOrder).WithMany(p => p.ProductionRollHeights)
                .HasForeignKey(d => d.ProductionOrderId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_roll_height_order");
        });

        modelBuilder.Entity<Shift>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("shifts");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
            entity.Property(e => e.Description)
                .HasMaxLength(255)
                .HasColumnName("description");
            entity.Property(e => e.EndTime)
                .HasColumnType("time")
                .HasColumnName("end_time");
            entity.Property(e => e.IsActive)
                .IsRequired()
                .HasDefaultValueSql("'1'")
                .HasColumnName("is_active");
            entity.Property(e => e.Name)
                .HasMaxLength(50)
                .HasColumnName("name");
            entity.Property(e => e.StartTime)
                .HasColumnType("time")
                .HasColumnName("start_time");
            entity.Property(e => e.UpdatedAt)
                .ValueGeneratedOnAddOrUpdate()
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(100)
                .HasColumnName("updated_by");
        });

        modelBuilder.Entity<Staff>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.ToTable("staff");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
            entity.Property(e => e.IsActive)
                .IsRequired()
                .HasDefaultValueSql("'1'")
                .HasColumnName("is_active");
            entity.Property(e => e.StaffName)
                .HasMaxLength(150)
                .HasColumnName("staff_name");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("datetime")
                .HasColumnName("updated_at");
            entity.Property(e => e.UpdatedBy)
                .HasMaxLength(100)
                .HasColumnName("updated_by");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
