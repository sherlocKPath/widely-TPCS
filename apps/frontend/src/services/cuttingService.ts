import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { PaginatedResult } from "@/types/production";
import type { CuttingListDto, CuttingFilterParams } from "@/types/cutting";

export const cuttingService = {
  getList: (params?: CuttingFilterParams) =>
    api.get<ApiResponse<PaginatedResult<CuttingListDto>>>("/production/cuttings", { params }),
};
