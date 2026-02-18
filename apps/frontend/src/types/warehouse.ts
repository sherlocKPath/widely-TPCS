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