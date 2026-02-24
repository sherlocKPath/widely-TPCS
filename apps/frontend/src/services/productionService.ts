import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { PaginatedResult } from "@/types/production";
import type {
  ProductionOrderListItem,
  ProductionOrderFilterParams,
  ProductionOrderDetail,
} from "@/types/molding";

export const productionService = {
  getOrders: (params?: ProductionOrderFilterParams) =>
    api.get<ApiResponse<PaginatedResult<ProductionOrderListItem>>>("/production/orders", { params }),

  getOrderById: (id: string) =>
    api.get<ApiResponse<ProductionOrderDetail>>(`/production/orders/${id}`),

  getOrderByJobOrderId: (jobOrderId: string) =>
    api.get<ApiResponse<ProductionOrderDetail>>(`/production/orders/by-job-order/${jobOrderId}`),

  saveRollHeights: (data: { productionOrderId: string; heights: { indexNo: number; height: number }[] }) =>
    api.post<ApiResponse<boolean>>("/production/orders/roll-heights", data),

  saveRemark: (data: { productionOrderId: string; remark: string | null }) =>
    api.post<ApiResponse<boolean>>("/production/orders/remarks", data),
};
