import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { UserListItem, UserDetail, CreateUserRequest, UpdateUserRequest, RoleOption } from "@/types/user";

export const userService = {
  getAll: () =>
    api.get<ApiResponse<UserListItem[]>>("/user"),

  getById: (id: string) =>
    api.get<ApiResponse<UserDetail>>(`/user/${id}`),

  create: (data: CreateUserRequest) =>
    api.post<ApiResponse<UserListItem>>("/user", data),

  update: (id: string, data: UpdateUserRequest) =>
    api.put<ApiResponse<object>>(`/user/${id}`, data),

  delete: (id: string) =>
    api.delete<ApiResponse<object>>(`/user/${id}`),

  changePassword: (id: string, newPassword: string) =>
    api.post<ApiResponse<object>>(`/user/${id}/change-password`, { newPassword }),

  getRoleOptions: () =>
    api.get<ApiResponse<RoleOption[]>>("/user/roles"),
};
