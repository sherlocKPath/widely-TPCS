using TPCS.Api.Business.Interfaces;
using TPCS.Api.Business.Services;
using TPCS.Api.DataAccess.Repositories.Implementations;
using TPCS.Api.DataAccess.Repositories.Interfaces;

namespace TPCS.Api.Extensions;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddRepositories(this IServiceCollection services)
    {
        services.AddScoped(typeof(IGenericRepository<>), typeof(GenericRepository<>));
        services.AddScoped<IUnitOfWork, UnitOfWork>();
        return services;
    }

    public static IServiceCollection AddBusinessServices(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IRoleService, RoleService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<IMasterService, MasterService>();
        services.AddScoped<IJobOrderService, JobOrderService>();
        services.AddScoped<ISyncJobService, SyncJobService>();
        services.AddScoped<IWarehouseService, WarehouseService>(); 
        services.AddScoped<IMaterialService, MaterialService>();
        services.AddScoped<IProductionOrderService, ProductionOrderService>();
        services.AddScoped<IDemoldService, DemoldService>();
        services.AddScoped<ICuttingService, CuttingService>();
        services.AddScoped<IStaffService, StaffService>();
        services.AddScoped<IMachinesService, MachinesService>();
        services.AddScoped<IPackSizeService, PackSizeService>();
        services.AddScoped<IShiftService, ShiftService>();
        services.AddScoped<IReportService, ReportService>();
        services.AddScoped<IDashboardService, DashboardService>();
        services.AddScoped<IWarehouseOutboundService, WarehouseOutboundService>();
        return services;
    }
}
