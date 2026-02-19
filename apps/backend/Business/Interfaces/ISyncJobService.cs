using TPCS.Api.DTOs.Production;

namespace TPCS.Api.Business.Interfaces;

public interface ISyncJobService
{
    Task<SyncJobResultDto> SyncAsync();
}
