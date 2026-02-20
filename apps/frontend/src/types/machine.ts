export interface MachineListItem {
  machineCode: string;
  machineName: string | null;
  machineType: string | null;
  supportProduct: string | null;
  capacity: string | null;
  isActive: boolean;
}

export interface CreateMachineRequest {
  machineCode: string;
  machineName: string;
  machineType: string;
  supportProduct: string;
  capacity: string;
  isActive: boolean;
}

export interface UpdateMachineRequest {
  machineName?: string;
  machineType?: string;
  supportProduct?: string;
  capacity?: string;
  isActive?: boolean;
}
