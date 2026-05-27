export interface JobOrderItem {
  id: string;
  jobNo: string;
  productCode: string;
  shortCode: string;
  quantity: number;
  orderDate: string;
  statusCode: string;
  statusName: string;
  hasMoldingRecord: boolean;
  rollCount: number | null;
  vacPieces: number | null;
  cutPieces: number | null;
  demoldPieces: number | null;
}

export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

export interface JobOrderFilterParams {
  jobNo?: string;
  productCode?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface JobOrderSearchParams extends JobOrderFilterParams {
  search?: string;
}

export interface RequisitionItem {
  id: string | number;
  jobOrderId: string;
  productCode: string;
  materialId: string;
  lotNo: string;
  mfgDate: string;
  qty: number;
  remark?: string;
}

export interface MaterialFilterParams {
  jobNo?: string;
  productCode?: string;
  matId?: string;
  lotNo?: string;
  reqStartDate?: string;
  reqEndDate?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface MaterialRequisitionItemDto {
  id: string;
  seq: number;
  materialCode: string | null;
  locationCode: string | null;
  lotNo: string | null;
  productionDate: string | null;
  requisitionDate: string | null;
  amount: number | null;
  remark: string | null;
  createdAt: string | null;
  createdBy: string | null;
}

export interface MaterialRequisitionDetailDto {
  jobOrderId: string;
  jobNo: string;
  productCode: string;
  materialCode: string | null;
  shortCode: string;
  statusCode: string;
  statusName: string;
  orderQty: number;
  orderDate: string;
  molCode: string | null;
  molLenght: number | null;
  molPiece: number | null;
  matRollLenght: number | null;
  matRollQty: number | null;
  mode: "create" | "edit";
  items: MaterialRequisitionItemDto[];
}

export interface MaterialRequisitionSaveRequest {
  jobOrderId: string;
  jobNo?: string;
  productCode?: string;
  items: MaterialRequisitionItemRequest[];
}

export interface MaterialRequisitionItemRequest {
  id?: string;
  materialCode?: string;
  materialName?: string;
  locationCode?: string;
  lotNo?: string;
  productionDate?: string;
  requisitionDate?: string;
  amount?: number;
  remark?: string;
}

export interface SyncJobResult {
  created: number;
  updated: number;
  skipped: number;
}

export interface MaterialRequisitionGroupDto {
  jobOrderId: string;
  jobNo: string;
  productCode: string;
  shortCode: string;
  statusCode: string;
  statusName: string;
  itemCount: number;
  totalAmount: number;
  items: MaterialRequisitionItemDto[];
}

export interface MaterialLookupDto {
  matCode: string;
  matName: string;
}

export interface VacRecordItem {
  productionDate: string | null;
  machineCode: string | null;
  materialCode: string | null;
  lotNo: string | null;
  materialProductionDate: string | null;
  rollQty: number | null;
  weight: number | null;
  qtyA: number | null;
  qtyB: number | null;
  qtyDefect: number | null;
}

export interface CutRecordItem {
  cuttingDate: string;
  machineCode: string | null;
  qtyA: number;
  qtyB: number;
  qtyDefect: number;
}

export interface DemoldRecordItem {
  demoldDate: string;
  packSizeAmount: number;
  qtyA: number;
  qtyB: number;
  qtyDefect: number;
}
