import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type {
  MachineListItem,
  CreateMachineRequest,
  UpdateMachineRequest,
} from "@/types/machine";

export const machineService = {
  getAll: (search?: string) =>
    api.get<ApiResponse<MachineListItem[]>>("/machines", {
      params: search ? { search } : undefined,
    }),

  create: (payload: CreateMachineRequest) =>
    api.post<ApiResponse<MachineListItem>>("/machines", payload),

  update: (machineCode: string, payload: UpdateMachineRequest) =>
    api.put<ApiResponse<MachineListItem>>(`/machines/${machineCode}`, payload),

  delete: (machineCode: string) =>
    api.delete<ApiResponse<object>>(`/machines/${machineCode}`),
};
