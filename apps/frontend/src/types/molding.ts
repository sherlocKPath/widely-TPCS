export interface ProductionOrderListItem {
  id: string;
  jobOrderId: string;
  jobNo: string;
  productCode: string;
  machineId: number;
  machineCode: string;
  machineName: string;
  productionDate: string;
  startTime: string;
  endTime: string;
  shiftId: number | null;
  shift: string | null;
  color: string | null;
  filmCode: string | null;
  remark: string | null;
  rollQtyTotal: number;
}

export interface ProductionOrderGroupDto {
  jobOrderId: string;
  jobNo: string;
  productCode: string;
  shortCode: string;
  statusCode: string;
  statusName: string;
  orderCount: number;
  orders: ProductionOrderListItem[];
}

export interface ProductionOrderDeleteInfo {
  jobNo: string;
  statusCode: string;
  isCompleted: boolean;
  hasDownstream: boolean;
  rollCount: number;
}

export interface ProductionOrderFilterParams {
  jobNo?: string;
  productCode?: string;
  machineCode?: string;
  shift?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

// --- Detail types ---

export interface ProductionOrderDetail {
  id: string;
  jobOrderId: string | null;
  jobNo: string;
  productCode: string;
  productName: string | null;
  statusCode: string;
  statusName: string;
  machineId: number;
  machineCode: string;
  machineName: string;
  productionDate: string;
  startTime: string;
  endTime: string;
  shiftId: number | null;
  shift: string | null;
  width: number | null;
  length: number | null;
  height: number | null;
  thickness: number | null;
  color: string | null;
  filmCode: string | null;
  remark: string | null;
  orderQty: number;
  materialCode: string | null;
  molPiece: number | null;
  mode: string;
  records: ProductionRecordItem[];
  rollHeights: ProductionRollHeightItem[];
}

export interface ProductionRecordItem {
  id: string;
  seq: number | null;
  lotNo: string | null;
  materialCode: string | null;
  materialProductionDate: string | null;
  rollQty: number | null;
  productionDate: string | null;
  shift: string | null;
  weight: number | null;
  thicknessBeforeVac: number | null;
  thicknessAfterVac: number | null;
  qtyA: number | null;
  qtyB: number | null;
  qtyDefect: number | null;
  isDemoldCompleted: boolean | null;
  isBoxNoHole: boolean | null;
  isBoxNotFoldable: boolean | null;
  isBrittle: boolean | null;
  isSoft: boolean | null;
  isUnevenWidth: boolean | null;
  isWrinkled: boolean | null;
  isFoamStuck: boolean | null;
  isColorDefect: boolean | null;
  isFilmNotAdhered: boolean | null;
  isFilmWrinkled: boolean | null;
  isFilmMisaligned: boolean | null;
  isLidClosable: boolean | null;
  isForeignObject: boolean | null;
  defectRemark: string | null;
  createdBy: string | null;
  createdAt: string | null;
  updatedBy: string | null;
  updatedAt: string | null;
}

export interface ProductionRollHeightItem {
  id: string;
  indexNo: number | null;
  height: number | null;
}
