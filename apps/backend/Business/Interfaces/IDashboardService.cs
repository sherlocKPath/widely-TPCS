using TPCS.Api.DTOs.Dashboard;

namespace TPCS.Api.Business.Interfaces;

public interface IDashboardService
{
    /// <summary>
    /// Returns aggregated KPI summary for the given date (defaults to today).
    /// </summary>
    Task<DashboardSummaryDto> GetSummaryAsync(DateOnly? date = null);
}
