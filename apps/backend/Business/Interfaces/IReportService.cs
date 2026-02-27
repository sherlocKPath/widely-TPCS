using TPCS.Api.DTOs.Report;

namespace TPCS.Api.Business.Interfaces;

public interface IReportService
{
    Task<MoldingVsMaterialReportDto> GetMoldingVsMaterialAsync(ReportFilterRequest filter);
    Task<DemoldVsWarehouseReportDto> GetDemoldVsWarehouseAsync(ReportFilterRequest filter);
}
