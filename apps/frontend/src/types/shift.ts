export interface ShiftListItem {
  id: number;
  name: string;
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  isActive: boolean;
  description: string | null;
}

export interface CreateShiftRequest {
  name: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
  description: string;
}

export interface UpdateShiftRequest {
  name?: string;
  startTime?: string;
  endTime?: string;
  isActive?: boolean;
  description?: string;
}
