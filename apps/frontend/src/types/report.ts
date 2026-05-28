export interface ReportFilterParams {
  jobNo?: string;
  productCode?: string;
  startDate?: string;
  endDate?: string;
  excludeZeroDiff?: boolean;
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
  // กุญแจจับคู่ 2 ฝั่ง (แสดงใน tooltip ไม่ได้เป็นคอลัมน์)
  jobNo: string | null;

  // เบิกวัตถุดิบ (Material)
  materialDate: string | null;
  materialProductCode: string | null;
  materialCode: string | null;
  materialLotNo: string | null;
  materialAmount: number;

  // ขึ้นรูป (Molding)
  moldingDate: string | null;
  moldingProductCode: string | null;
  moldingMaterialCode: string | null;
  moldingLotNo: string | null;
  moldingRolls: number;

  // ผลต่าง (null = ข้อมูลไม่ครบทั้ง 2 ด้าน)
  difference: number | null;
}

export interface MoldingVsMaterialSummary {
  totalMaterialAmount: number;
  totalMoldingRolls: number;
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

  // ผลต่าง (null = ข้อมูลไม่ครบทั้ง 2 ด้าน)
  difference: number | null;
}

export interface DemoldVsWarehouseSummary {
  totalWarehousePcs: number;
  totalDemoldQty: number;
}
