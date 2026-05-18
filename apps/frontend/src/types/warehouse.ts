// สร้างไฟล์ใหม่แยกให้เป็นระเบียบ หรือจะรวมใน production.ts ก็ได้
export interface WarehouseDailySummaryItem {
  id: string; // เพิ่ม ID เพื่อใช้เป็น key ใน React
  date: string; // ISO String from backend
  productCount: number;
  jobCount: number;
  totalBoxes: number;
  totalPcs: number;
}

export interface WarehouseFilterParams {
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

export interface WarehouseInboundDetail {
  id: string;
  date: string; // ISO DateTime
  items: WarehouseInboundDetailItem[];
}

export interface WarehouseInboundDetailItem {
  id: string;
  productCode: string;
  productName?: string;
  productShortName?: string;
  jobOrderId: string;
  jobNo: string;
  jobStatusCode?: string;
  location: string;
  locationName?: string | null;
  qtyPerBox: number;
  pieceQty?: number | null;
  remainderQty?: number | null;
  remark?: string;
  slots: (number | null)[]; // Array of 17 slots (backend sends list of nullable ints)
}

export interface WarehouseInboundSaveRequest {
  id?: string; // Optional ID for update
  receiptDate: string; // ISO DateTime
  items: WarehouseInboundSaveRequestItem[];
}

export interface WarehouseInboundSaveRequestItem {
  id?: string; // Optional ID for update
  productCode: string;
  jobOrderId: string;
  location: string;
  itemPackId?: string;
  qtyPerBox: number;
  remainderQty?: number | null;
  slots: (number | null)[]; // Array of 17 slots (frontend sends list of nullable ints)
}

// ===== OUTBOUND =====

export interface WarehouseOutboundSummaryItem {
  id: string;
  date: string; // ISO DateTime
  productCount: number;
  jobCount: number;
  totalBoxes: number;
  totalPcs: number;
}

export interface WarehouseOutboundDetail {
  id: string;
  date: string; // ISO DateTime
  remark?: string;
  items: WarehouseOutboundDetailItem[];
}

export interface WarehouseOutboundDetailItem {
  id: string;
  productCode: string;
  jobOrderId?: string;
  jobNo?: string;
  location?: string;
  qtyPerBox?: number;
  totalQty?: number;
  pieceQty?: number;
  remark?: string;
}

export interface WarehouseOutboundSaveRequest {
  id?: string;
  issueDate: string; // ISO DateTime
  remark?: string;
  items: WarehouseOutboundSaveItemRequest[];
}

export interface WarehouseOutboundSaveItemRequest {
  id?: string;
  productCode: string;
  jobOrderId?: string;
  location?: string;
  qtyPerBox: number;
  totalQty: number;
  pieceQty?: number;
  remark?: string;
}