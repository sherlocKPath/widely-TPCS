import api from "@/lib/api";
import type { ApiResponse, ModuleItem } from "@/types/auth";
import type { RoleListItem, CreateRoleRequest, RolePermission, ModulePermissionItem } from "@/types/role";

export const roleService = {
  getAll: (search?: string) =>
    api.get<ApiResponse<RoleListItem[]>>("/role", { params: search ? { search } : undefined }),

  create: (data: CreateRoleRequest) =>
    api.post<ApiResponse<RoleListItem>>("/role", data),

  delete: (code: string) =>
    api.delete<ApiResponse<object>>(`/role/${code}`),

  getModules: () =>
    api.get<ApiResponse<ModuleItem[]>>("/role/modules"),

  getPermissions: (roleCode: string) =>
    api.get<ApiResponse<RolePermission>>(`/role/${roleCode}/permissions`),

  updatePermissions: (roleCode: string, modules: ModulePermissionItem[]) =>
    api.put<ApiResponse<object>>(`/role/${roleCode}/permissions`, modules),
};
