export interface MachineTypeOption {
  value: string;
  label: string;
}

export interface MachineListItem {
  id: number;
  machineCode: string;
  machineName: string | null;
  machineType: string | null;
  isActive: boolean;
  description: string | null;
}

export interface CreateMachineRequest {
  machineCode: string;
  machineName: string;
  machineType: string;
  description: string;
  isActive: boolean;
}

export interface UpdateMachineRequest {
  machineCode?: string;
  machineName?: string;
  machineType?: string;
  description?: string;
  isActive?: boolean;
}
