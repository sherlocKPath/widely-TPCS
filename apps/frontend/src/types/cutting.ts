export interface CuttingFilterParams {
  jobNo?: string;
  productCode?: string;
  machineCode?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

export interface CuttingItemSummaryDto {
  id: string;
  jobNo: string | null;
  productCode: string;
  productShortName: string | null;
  machineCode: string;
  totalA: number;
  totalB: number;
}

export interface CuttingListDto {
  id: string;
  cuttingDate: string;
  shiftName: string | null;
  startTime: string;
  endTime: string;
  remark: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  itemCount: number;
  staffCount: number;
  totalQty: number;
  items: CuttingItemSummaryDto[];
}

// ── Create ──

export interface CreateCuttingRequest {
  cuttingDate: string;
  shiftId: number;
}

// ── Detail Page Types ──

export interface CuttingDetailDto {
  id: string;
  cuttingDate: string;
  shiftId: number;
  shiftName: string | null;
  startTime: string;
  endTime: string;
  remark: string | null;
  createdBy: string | null;
  items: CuttingItemDetailDto[];
  staffs: CuttingStaffDetailDto[];
}

export interface CuttingItemDetailDto {
  id: string;
  jobOrderId: string;
  jobNo: string | null;
  productCode: string;
  productShortName: string | null;
  machineCode: string;
  jobStatusCode?: string;
}

export interface CuttingStaffDetailDto {
  staffId: string;
  staffName: string;
  performances: CuttingPerformanceDto[];
}

export interface CuttingPerformanceDto {
  id: string | null;
  cuttingItemId: string;
  qtyA: number | null;
  qtyB: number | null;
}

// ── Save Request Types ──

export interface SaveCuttingRequest {
  startTime: string;
  endTime: string;
  remark?: string;
  items: SaveCuttingItemRequest[];
  staffs: SaveCuttingStaffRequest[];
}

export interface SaveCuttingItemRequest {
  id?: string;
  jobOrderId: string;
  jobNo?: string;
  productCode: string;
  machineCode: string;
}

export interface SaveCuttingStaffRequest {
  staffId: string;
  performances: SaveCuttingPerformanceRequest[];
}

export interface SaveCuttingPerformanceRequest {
  id?: string;
  itemIndex: number;
  qtyA?: number;
  qtyB?: number;
}

// ── Lookup Types ──

export interface MachineLookupDto {
  machineCode: string;
  machineName: string | null;
}

export interface CuttingByDateDto {
  date: string; // ISO YYYY-MM-DD
  total: number;
}

export interface MoldingTotalDto {
  jobOrderId: string;
  jobNo: string | null;
  totalQtyA: number;
  totalQtyB: number;
  totalQty: number;
  existingCuttingByDate: CuttingByDateDto[];
  existingCuttingTotal: number;
}
