import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { PaginatedResult } from "@/types/production";
import type {
  ProductionOrderListItem,
  ProductionOrderGroupDto,
  ProductionOrderFilterParams,
  ProductionOrderDetail,
  ProductionOrderDeleteInfo,
} from "@/types/molding";

export const productionService = {
  createOrder: (data: { jobOrderId: string; shiftId: number | null; machineId: number; productionDate: string }) =>
    api.post<ApiResponse<string>>("/production/orders", data),

  getOrders: (params?: ProductionOrderFilterParams) =>
    api.get<ApiResponse<PaginatedResult<ProductionOrderListItem>>>("/production/orders", { params }),

  getGroupedOrders: (params?: ProductionOrderFilterParams) =>
    api.get<ApiResponse<PaginatedResult<ProductionOrderGroupDto>>>("/production/orders/grouped", { params }),

  getOrderById: (id: string) =>
    api.get<ApiResponse<ProductionOrderDetail>>(`/production/orders/${id}`),

  getOrderByJobOrderId: (jobOrderId: string) =>
    api.get<ApiResponse<ProductionOrderDetail>>(`/production/orders/by-job-order/${jobOrderId}`),

  saveRollHeights: (data: { productionOrderId: string; heights: { indexNo: number; height: number }[] }) =>
    api.post<ApiResponse<boolean>>("/production/orders/roll-heights", data),

  saveRemark: (data: { productionOrderId: string; remark: string | null }) =>
    api.post<ApiResponse<boolean>>("/production/orders/remarks", data),

  updateProductionDetails: (id: string, data: {
    productionDate: string;
    machineId: number;
    shiftId: number | null;
    startTime: string;
    endTime: string;
    filmCode?: string | null;
    width?: number | null;
    length?: number | null;
    height?: number | null;
    thickness?: number | null;
    color?: string | null;
  }) =>
    api.put<ApiResponse<boolean>>(`/production/orders/${id}/details`, data),

  createProductionRecord: (productionOrderId: string, data: {
    lotNo?: string | null;
    seq?: number | null;
    rollQty?: number | null;
    productionDate?: string | null;
    shift?: string | null;
    weight?: number | null;
    thicknessBeforeVac?: number | null;
    thicknessAfterVac?: number | null;
    qtyA?: number | null;
    qtyB?: number | null;
    qtyDefect?: number | null;
    isBoxNoHole?: boolean | null;
    isBoxNotFoldable?: boolean | null;
    isBrittle?: boolean | null;
    isSoft?: boolean | null;
    isUnevenWidth?: boolean | null;
    isWrinkled?: boolean | null;
    isFoamStuck?: boolean | null;
    isColorDefect?: boolean | null;
    isFilmNotAdhered?: boolean | null;
    isFilmWrinkled?: boolean | null;
    isFilmMisaligned?: boolean | null;
    isLidClosable?: boolean | null;
    isForeignObject?: boolean | null;
    defectRemark?: string | null;
  }) =>
    api.post<ApiResponse<boolean>>(`/production/orders/${productionOrderId}/records`, data),

  updateProductionRecord: (recordId: string, data: {
    lotNo?: string | null;
    seq?: number | null;
    rollQty?: number | null;
    productionDate?: string | null;
    shift?: string | null;
    weight?: number | null;
    thicknessBeforeVac?: number | null;
    thicknessAfterVac?: number | null;
    qtyA?: number | null;
    qtyB?: number | null;
    qtyDefect?: number | null;
    isBoxNoHole?: boolean | null;
    isBoxNotFoldable?: boolean | null;
    isBrittle?: boolean | null;
    isSoft?: boolean | null;
    isUnevenWidth?: boolean | null;
    isWrinkled?: boolean | null;
    isFoamStuck?: boolean | null;
    isColorDefect?: boolean | null;
    isFilmNotAdhered?: boolean | null;
    isFilmWrinkled?: boolean | null;
    isFilmMisaligned?: boolean | null;
    isLidClosable?: boolean | null;
    isForeignObject?: boolean | null;
    defectRemark?: string | null;
  }) =>
    api.put<ApiResponse<boolean>>(`/production/orders/records/${recordId}`, data),

  deleteProductionRecord: (recordId: string) =>
    api.delete<ApiResponse<boolean>>(`/production/orders/records/${recordId}`),

  getOrderDeleteInfo: (orderId: string) =>
    api.get<ApiResponse<ProductionOrderDeleteInfo>>(`/production/orders/${orderId}/delete-info`),

  deleteProductionOrder: (orderId: string) =>
    api.delete<ApiResponse<boolean>>(`/production/orders/${orderId}`),
};
