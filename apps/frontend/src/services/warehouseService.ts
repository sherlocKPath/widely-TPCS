import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { PaginatedResult } from "@/types/production"; // ใช้ร่วมกันได้ถ้าโครงสร้างเหมือนกัน
import type {
  WarehouseDailySummaryItem,
  WarehouseFilterParams,
  WarehouseInboundDetail,
  WarehouseInboundSaveRequest,
} from "@/types/warehouse";

export const warehouseService = {
  getDailyInboundSummary: (params?: WarehouseFilterParams) =>
    api.get<ApiResponse<PaginatedResult<WarehouseDailySummaryItem>>>(
      "/warehouse/inbound/daily-summary",
      { params },
    ),

  getInboundDetail: (id: string) =>
    api.get<ApiResponse<WarehouseInboundDetail>>(`/warehouse/inbound/${id}`),

  saveInbound: (data: WarehouseInboundSaveRequest) =>
    api.post<ApiResponse<string>>("/warehouse/inbound", data),
};
