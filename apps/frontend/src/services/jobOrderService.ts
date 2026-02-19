import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
// 1. เพิ่ม JobOrderSearchParams เข้าไปใน import
import type { PaginatedResult, JobOrderItem, JobOrderFilterParams, SyncJobResult, JobOrderSearchParams } from "@/types/production";

export const jobOrderService = {
  // 2. ปรับปรุง getJobOrders ให้รับพารามิเตอร์แบบใหม่ที่มี search ได้
  getJobOrders: (params?: JobOrderSearchParams) =>
    api.get<ApiResponse<PaginatedResult<JobOrderItem>>>("/production/job-orders", { params }),

  syncJobs: () =>
    api.post<ApiResponse<SyncJobResult>>("/production/sync-jobs"),
};

