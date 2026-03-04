import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { PaginatedResult } from "@/types/production";
import type {
  WarehouseOutboundSummaryItem,
  WarehouseOutboundDetail,
  WarehouseOutboundSaveRequest,
} from "@/types/warehouse";

export const warehouseOutboundService = {
  getDailyOutboundSummary: (params?: {
    startDate?: string;
    endDate?: string;
    page?: number;
    pageSize?: number;
  }) =>
    api.get<ApiResponse<PaginatedResult<WarehouseOutboundSummaryItem>>>(
      "/warehouse/outbound/daily-summary",
      { params },
    ),

  getOutboundDetail: (id: string) =>
    api.get<ApiResponse<WarehouseOutboundDetail>>(`/warehouse/outbound/${id}`),

  saveOutbound: (data: WarehouseOutboundSaveRequest) =>
    api.post<ApiResponse<string>>("/warehouse/outbound", data),

  createEmptyOutbound: (date: string) =>
    api.post<ApiResponse<string>>(
      `/warehouse/outbound/create-empty?date=${date}`,
    ),

  deleteOutboundItem: (itemId: string) =>
    api.delete<ApiResponse<string>>(`/warehouse/outbound/item/${itemId}`),

  deleteOutbound: (id: string) =>
    api.delete<ApiResponse<string>>(`/warehouse/outbound/${id}`),
};
