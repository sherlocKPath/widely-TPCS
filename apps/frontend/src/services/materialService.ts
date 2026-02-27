import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type {
  PaginatedResult,
  MaterialRequisitionGroupDto,
  MaterialRequisitionDetailDto,
  MaterialRequisitionSaveRequest,
  MaterialRequisitionItemDto,
  MaterialRequisitionItemRequest,
  MaterialFilterParams,
  MaterialLookupDto,
} from "@/types/production";

export const materialService = {
  getList: (params?: MaterialFilterParams) =>
    api.get<ApiResponse<PaginatedResult<MaterialRequisitionGroupDto>>>("/production/materials", { params }),

  getDetail: (id: string) =>
    api.get<ApiResponse<MaterialRequisitionDetailDto>>(`/production/materials/${id}`),

  create: (data: MaterialRequisitionSaveRequest) =>
    api.post<ApiResponse<object>>("/production/materials", data),

  update: (id: string, data: MaterialRequisitionSaveRequest) =>
    api.put<ApiResponse<object>>(`/production/materials/${id}`, data),

  addItem: (jobOrderId: string, data: MaterialRequisitionItemRequest) =>
    api.post<ApiResponse<MaterialRequisitionItemDto>>(`/production/materials/${jobOrderId}/items`, data),

  updateItem: (jobOrderId: string, itemId: string, data: MaterialRequisitionItemRequest) =>
    api.put<ApiResponse<object>>(`/production/materials/${jobOrderId}/items/${itemId}`, data),

  deleteItem: (jobOrderId: string, itemId: string) =>
    api.delete<ApiResponse<object>>(`/production/materials/${jobOrderId}/items/${itemId}`),

  lookupMaterials: (search?: string) =>
    api.get<ApiResponse<MaterialLookupDto[]>>("/production/materials/lookup/materials", {
      params: search ? { search } : undefined,
    }),
};
