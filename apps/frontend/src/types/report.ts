export interface ReportFilterParams {
  jobNo?: string;
  productCode?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

// ── Report 1: ขึ้นรูป vs เบิกวัตถุดิบ ──

export interface MoldingVsMaterialReport {
  items: MoldingVsMaterialItem[];
  summary: MoldingVsMaterialSummary;
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface MoldingVsMaterialItem {
  jobOrderId: string;
  jobNo: string;
  productCode: string;
  productName: string | null;
  orderQty: number;
  moldingRecordCount: number;
  moldingQtyA: number;
  moldingQtyB: number;
  moldingQtyDefect: number;
  moldingTotalGood: number;
  materialItemCount: number;
  materialTotalRolls: number;
  statusCode: string;
  statusName: string;
}

export interface MoldingVsMaterialSummary {
  totalJobs: number;
  totalMoldingGood: number;
  totalMoldingDefect: number;
  totalMaterialRolls: number;
  jobsWithMolding: number;
  jobsWithMaterial: number;
}

// ── Report 2: แกะสินค้า vs เข้าคลัง ──

export interface DemoldVsWarehouseReport {
  items: DemoldVsWarehouseItem[];
  summary: DemoldVsWarehouseSummary;
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DemoldVsWarehouseItem {
  jobOrderId: string;
  jobNo: string;
  productCode: string;
  productName: string | null;
  orderQty: number;
  demoldItemCount: number;
  demoldTotalQty: number;
  warehouseItemCount: number;
  warehouseTotalBoxes: number;
  warehouseTotalPcs: number;
  statusCode: string;
  statusName: string;
}

export interface DemoldVsWarehouseSummary {
  totalJobs: number;
  totalDemoldQty: number;
  totalWarehouseBoxes: number;
  totalWarehousePcs: number;
  jobsWithDemold: number;
  jobsWithWarehouse: number;
}
