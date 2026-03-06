import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { StaffListItem, CreateStaffRequest, UpdateStaffRequest } from "@/types/staff";

export const staffService = {
  getAll: (search?: string) =>
    api.get<ApiResponse<StaffListItem[]>>("/staff", {
      params: search ? { search } : undefined,
    }),

  create: (payload: CreateStaffRequest) =>
    api.post<ApiResponse<StaffListItem>>("/staff", payload),

  update: (id: string, payload: UpdateStaffRequest) =>
    api.put<ApiResponse<StaffListItem>>(`/staff/${id}`, payload),

  delete: (id: string) =>
    api.delete<ApiResponse<object>>(`/staff/${id}`),
};
