using TPCS.Api.DTOs.Dashboard;

namespace TPCS.Api.Business.Interfaces;

public interface IDashboardService
{
    /// <summary>
    /// Returns aggregated KPI summary for the given date (defaults to today).
    /// </summary>
    Task<DashboardSummaryDto> GetSummaryAsync(DateOnly? date = null);

    /// <summary>
    /// Returns production orders that are currently active (today's date, current time within start/end).
    /// </summary>
    Task<List<ActiveProductionOrderDto>> GetActiveProductionOrdersAsync();
}
