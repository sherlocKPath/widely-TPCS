export interface DemoldFilterParams {
  jobNo?: string;
  productCode?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

export interface DemoldItemSummaryDto {
  id: string;
  jobNo: string | null;
  productCode: string;
  productShortName: string | null;
  packSizeCode: string | null;
  packSizeAmount: number;
  staffCount: number;
  totalQty: number;
}

export interface CreateDemoldRequest {
  demoldDate: string;
  shiftId: number;
}

export interface DemoldListDto {
  id: string;
  demoldDate: string;
  shiftName: string | null;
  startTime: string;
  endTime: string;
  remark: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  itemCount: number;
  staffCount: number;
  totalQty: number;
  items: DemoldItemSummaryDto[];
}

// ── Detail Page Types ──

export interface DemoldDetailDto {
  id: string;
  demoldDate: string;
  shiftId: number;
  shiftName: string | null;
  startTime: string;
  endTime: string;
  remark: string | null;
  createdBy: string | null;
  items: DemoldItemDetailDto[];
  staffs: DemoldStaffDetailDto[];
}

export interface DemoldItemDetailDto {
  id: string;
  jobOrderId: string;
  jobNo: string | null;
  productCode: string;
  productShortName: string | null;
  packSizeId: string;
  packSizeAmount: number;
  jobStatusCode?: string;
}

export interface DemoldStaffDetailDto {
  staffId: string;
  staffName: string;
  performances: DemoldPerformanceDto[];
}

export interface DemoldPerformanceDto {
  id: string | null;
  demoldItemId: string;
  qtyA: number | null;
  qtyB: number | null;
}

// ── Save Request Types ──

export interface SaveDemoldRequest {
  startTime: string;
  endTime: string;
  remark?: string;
  items: SaveDemoldItemRequest[];
  staffs: SaveDemoldStaffRequest[];
}

export interface SaveDemoldItemRequest {
  id?: string;
  jobOrderId: string;
  jobNo?: string;
  productCode: string;
  packSizeId: string;
  packSizeAmount: number;
}

export interface SaveDemoldStaffRequest {
  staffId: string;
  performances: SaveDemoldPerformanceRequest[];
}

export interface SaveDemoldPerformanceRequest {
  id?: string;
  itemIndex: number;    // Index ของ item ใน items[] array
  qtyA?: number;
  qtyB?: number;
}

// ── Lookup Types ──

export interface JobOrderLookupDto {
  id: string;
  jobNo: string;
  productCode: string;
  productShortName: string | null;
}

export interface PackSizeLookupDto {
  id: string;
  packSizeCode: string | null;
  amount: number;
  packAmount: number;
}

export interface DemoldByDateDto {
  date: string; // ISO YYYY-MM-DD
  pieces: number;
}

export interface DemoldValidationDto {
  jobOrderId: string;
  jobNo: string | null;
  moldingTotalQty: number;
  hasCutting: boolean;
  molPiece: number | null;
  existingDemoldByDate: DemoldByDateDto[];
  existingDemoldPieces: number;
  limit: number;
}
