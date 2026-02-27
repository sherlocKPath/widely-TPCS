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
  date: string;
  productCode: string;
  lotNo: string;
  materialDate: string | null;
  materialTotalAmount: number;
  moldingDate: string | null;
  moldingTotalGood: number;
  difference: number;
}

export interface MoldingVsMaterialSummary {
  totalMaterialAmount: number;
  totalMoldingGood: number;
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
  date: string;
  productCode: string;
  jobNo: string;
  warehouseDate: string | null;
  warehouseTotalPcs: number;
  demoldDate: string | null;
  demoldTotalQty: number;
  difference: number;
}

export interface DemoldVsWarehouseSummary {
  totalWarehousePcs: number;
  totalDemoldQty: number;
}
