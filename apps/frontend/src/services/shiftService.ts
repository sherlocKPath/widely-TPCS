import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type {
  ShiftListItem,
  CreateShiftRequest,
  UpdateShiftRequest,
} from "@/types/shift";

export const shiftService = {
  getAll: (search?: string) =>
    api.get<ApiResponse<ShiftListItem[]>>("/shifts", {
      params: search ? { search } : undefined,
    }),

  create: (payload: CreateShiftRequest) =>
    api.post<ApiResponse<ShiftListItem>>("/shifts", payload),

  update: (id: number, payload: UpdateShiftRequest) =>
    api.put<ApiResponse<ShiftListItem>>(`/shifts/${id}`, payload),

  delete: (id: number) =>
    api.delete<ApiResponse<object>>(`/shifts/${id}`),
};
