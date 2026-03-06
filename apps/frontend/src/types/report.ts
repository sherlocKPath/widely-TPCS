export interface ReportFilterParams {
  jobNo?: string;
  productCode?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
  sortField?: string;
  sortDirection?: "asc" | "desc";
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
  // เบิกวัตถุดิบ (Material)
  materialDate: string | null;
  materialProductCode: string | null;
  materialLotNo: string | null;
  materialTotalAmount: number;

  // การผลิต — แกะสินค้า (Demold)
  demoldDate: string | null;
  demoldProductCode: string | null;
  demoldLotNo: string | null;
  demoldTotalQty: number;

  // ผลต่าง
  difference: number;
}

export interface MoldingVsMaterialSummary {
  totalMaterialAmount: number;
  totalDemoldQty: number;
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
  // เข้าคลัง (Warehouse)
  warehouseDate: string | null;
  warehouseProductCode: string | null;
  warehouseJobNo: string | null;
  warehouseTotalPcs: number;

  // แกะสินค้า (Demold)
  demoldDate: string | null;
  demoldProductCode: string | null;
  demoldJobNo: string | null;
  demoldTotalQty: number;

  // ผลต่าง
  difference: number;
}

export interface DemoldVsWarehouseSummary {
  totalWarehousePcs: number;
  totalDemoldQty: number;
}
