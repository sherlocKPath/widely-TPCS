import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { PaginatedResult } from "@/types/production";
import type { JobOrderLookupDto } from "@/types/demold";
import type {
  CuttingListDto,
  CuttingFilterParams,
  CreateCuttingRequest,
  CuttingDetailDto,
  SaveCuttingRequest,
  MachineLookupDto,
  MoldingTotalDto,
} from "@/types/cutting";

export const cuttingService = {
  getList: (params?: CuttingFilterParams) =>
    api.get<ApiResponse<PaginatedResult<CuttingListDto>>>("/production/cuttings", { params }),
  create: (data: CreateCuttingRequest) =>
    api.post<ApiResponse<{ id: string }>>("/production/cuttings", data),
  getDetail: (id: string) =>
    api.get<ApiResponse<CuttingDetailDto>>(`/production/cuttings/${id}`),
  save: (id: string, data: SaveCuttingRequest) =>
    api.put<ApiResponse<string>>(`/production/cuttings/${id}`, data),
  deleteCutting: (id: string) =>
    api.delete<ApiResponse<boolean>>(`/production/cuttings/${id}`),
  lookupJobOrders: (search?: string) =>
    api.get<ApiResponse<JobOrderLookupDto[]>>("/production/cuttings/lookup/job-orders", {
      params: search ? { search } : undefined,
    }),
  lookupMachines: () =>
    api.get<ApiResponse<MachineLookupDto[]>>("/production/cuttings/lookup/machines"),
  getMoldingTotals: (jobOrderIds: string[], excludeCuttingId?: string) =>
    api.get<ApiResponse<MoldingTotalDto[]>>("/production/cuttings/lookup/molding-totals", {
      params: {
        jobOrderIds: jobOrderIds.join(","),
        ...(excludeCuttingId ? { excludeCuttingId } : {}),
      },
    }),
};
