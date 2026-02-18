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
};
