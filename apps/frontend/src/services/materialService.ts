import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type {
  PaginatedResult,
  MaterialRequisitionGroupDto,
  MaterialRequisitionDetailDto,
  MaterialRequisitionSaveRequest,
  MaterialFilterParams,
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
};
