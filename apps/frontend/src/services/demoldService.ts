import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { PaginatedResult } from "@/types/production";
import type {
  DemoldListDto,
  DemoldFilterParams,
  CreateDemoldRequest,
  DemoldDetailDto,
  SaveDemoldRequest,
  JobOrderLookupDto,
  PackSizeLookupDto,
  DemoldValidationDto,
} from "@/types/demold";

export const demoldService = {
  getList: (params?: DemoldFilterParams) =>
    api.get<ApiResponse<PaginatedResult<DemoldListDto>>>("/production/demolds", { params }),
  create: (data: CreateDemoldRequest) =>
    api.post<ApiResponse<{ id: string }>>("/production/demolds", data),
  getDetail: (id: string) =>
    api.get<ApiResponse<DemoldDetailDto>>(`/production/demolds/${id}`),
  save: (id: string, data: SaveDemoldRequest) =>
    api.put<ApiResponse<string>>(`/production/demolds/${id}`, data),
  deleteDemold: (id: string) =>
    api.delete<ApiResponse<boolean>>(`/production/demolds/${id}`),
  lookupJobOrders: (search?: string) =>
    api.get<ApiResponse<JobOrderLookupDto[]>>("/production/demolds/lookup/job-orders", {
      params: search ? { search } : undefined,
    }),
  lookupPackSizes: (productCode: string) =>
    api.get<ApiResponse<PackSizeLookupDto[]>>(`/production/demolds/lookup/pack-sizes/${productCode}`),
  getValidationLimits: (jobOrderIds: string[], excludeDemoldId?: string) =>
    api.get<ApiResponse<DemoldValidationDto[]>>("/production/demolds/lookup/validation-limits", {
      params: {
        jobOrderIds: jobOrderIds.join(","),
        ...(excludeDemoldId ? { excludeDemoldId } : {}),
      },
    }),
};
