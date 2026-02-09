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
        // Register business services here as they are created
        // Example: services.AddScoped<IMachineService, MachineService>();
        return services;
    }
}
