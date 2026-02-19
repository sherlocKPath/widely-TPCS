import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { PaginatedResult, JobOrderItem, JobOrderFilterParams, SyncJobResult } from "@/types/production";

export const jobOrderService = {
  getJobOrders: (params?: JobOrderFilterParams) =>
    api.get<ApiResponse<PaginatedResult<JobOrderItem>>>("/production/job-orders", { params }),

  syncJobs: () =>
    api.post<ApiResponse<SyncJobResult>>("/production/sync-jobs"),
};
