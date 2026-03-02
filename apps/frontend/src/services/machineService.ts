import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type {
  MachineTypeOption,
  MachineListItem,
  CreateMachineRequest,
  UpdateMachineRequest,
} from "@/types/machine";

export const machineService = {
  getTypes: () =>
    api.get<ApiResponse<MachineTypeOption[]>>("/machines/types"),

  getAll: (search?: string) =>
    api.get<ApiResponse<MachineListItem[]>>("/machines", {
      params: search ? { search } : undefined,
    }),

  create: (payload: CreateMachineRequest) =>
    api.post<ApiResponse<MachineListItem>>("/machines", payload),

  update: (id: number, payload: UpdateMachineRequest) =>
    api.put<ApiResponse<MachineListItem>>(`/machines/${id}`, payload),

  delete: (id: number) =>
    api.delete<ApiResponse<object>>(`/machines/${id}`),
};
