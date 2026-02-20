// StaffListItem — ตรงกับ StaffListDto ที่ backend return
export interface StaffListItem {
  id: string;        // Guid
  staffName: string; // staff_name column
  isActive: boolean;
  createdAt: string | null;
}

// CreateStaffRequest — ตรงกับ DB: staff_name + is_active เท่านั้น
export interface CreateStaffRequest {
  staffName: string;
  isActive: boolean;
}

// UpdateStaffRequest — ตรงกับ DB: staff_name + is_active เท่านั้น
export interface UpdateStaffRequest {
  staffName?: string;
  isActive?: boolean;
}
