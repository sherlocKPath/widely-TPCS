import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { PaginatedResult } from "@/types/production";
import type { DemoldListDto, DemoldFilterParams } from "@/types/demold";

export const demoldService = {
  getList: (params?: DemoldFilterParams) =>
    api.get<ApiResponse<PaginatedResult<DemoldListDto>>>("/production/demolds", { params }),
};
