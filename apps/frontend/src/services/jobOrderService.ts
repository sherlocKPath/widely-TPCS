import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { PaginatedResult, JobOrderItem, JobOrderFilterParams } from "@/types/production";

export const jobOrderService = {
  getJobOrders: (params?: JobOrderFilterParams) =>
    api.get<ApiResponse<PaginatedResult<JobOrderItem>>>("/production/job-orders", { params }),
};
