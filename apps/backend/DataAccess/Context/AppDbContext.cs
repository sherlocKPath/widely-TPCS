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

    public virtual DbSet<JobStatus> JobStatuses { get; set; }

    public virtual DbSet<AppRoleModule> AppRoleModules { get; set; }

    public virtual DbSet<AppUser> AppUsers { get; set; }

    public virtual DbSet<JobOrder> JobOrders { get; set; }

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

        modelBuilder.Entity<JobOrder>(entity =>
        {
            entity.HasKey(e => e.JobNo).HasName("PRIMARY");

            entity.ToTable("job_order");

            entity.HasIndex(e => e.JobStatus, "fk_job_order_status");

            entity.Property(e => e.JobNo)
                .HasMaxLength(20)
                .HasColumnName("job_no");
            entity.Property(e => e.ProductCode)
                .HasMaxLength(50)
                .HasColumnName("product_code");
            entity.Property(e => e.ProductName)
                .HasMaxLength(200)
                .HasColumnName("product_name");
            entity.Property(e => e.OrderQty)
                .HasPrecision(10, 2)
                .HasColumnName("order_qty");
            entity.Property(e => e.OrderDate).HasColumnName("order_date");
            entity.Property(e => e.JobStatus)
                .HasMaxLength(20)
                .HasColumnName("job_status");
            entity.Property(e => e.MaterialCode)
                .HasMaxLength(50)
                .HasColumnName("material_code");
            entity.Property(e => e.IsCancelled).HasColumnName("is_cancelled");
            entity.Property(e => e.Remark)
                .HasColumnType("text")
                .HasColumnName("remark");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("datetime")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedBy)
                .HasMaxLength(100)
                .HasColumnName("created_by");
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
            entity.Property(e => e.StatusName)
                .HasMaxLength(50)
                .HasColumnName("status_name");
            entity.Property(e => e.DisplayOrder).HasColumnName("display_order");
            entity.Property(e => e.IsActive)
                .HasDefaultValue(true)
                .HasColumnName("is_active");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
