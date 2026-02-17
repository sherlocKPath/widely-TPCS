import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { PaginatedResult } from "@/types/production"; // ใช้ร่วมกันได้ถ้าโครงสร้างเหมือนกัน
import type { WarehouseDailySummaryItem, WarehouseFilterParams } from "@/types/warehouse";

export const warehouseService = {
  getDailyInboundSummary: (params?: WarehouseFilterParams) =>
    api.get<ApiResponse<PaginatedResult<WarehouseDailySummaryItem>>>("/warehouse/inbound/daily-summary", { params }),
};