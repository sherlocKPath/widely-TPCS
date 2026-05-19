import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type {
  ProductOption,
  PackSizeListItem,
  CreatePackSizeRequest,
  UpdatePackSizeRequest,
  PackSizeUsage,
} from "@/types/packSize";

export const packSizeService = {
  getProducts: () =>
    api.get<ApiResponse<ProductOption[]>>("/pack-sizes/products"),

  getAll: () =>
    api.get<ApiResponse<PackSizeListItem[]>>("/pack-sizes"),

  create: (payload: CreatePackSizeRequest) =>
    api.post<ApiResponse<PackSizeListItem>>("/pack-sizes", payload),

  update: (id: string, payload: UpdatePackSizeRequest) =>
    api.put<ApiResponse<PackSizeListItem>>(`/pack-sizes/${id}`, payload),

  delete: (id: string) =>
    api.delete<ApiResponse<object>>(`/pack-sizes/${id}`),

  getUsages: (id: string) =>
    api.get<ApiResponse<PackSizeUsage[]>>(`/pack-sizes/${id}/usages`),
};
