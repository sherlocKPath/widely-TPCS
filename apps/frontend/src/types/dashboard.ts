export interface DashboardSummary {
  date: string;
  jobOrders: JobOrderSummary;
  molding: MoldingSummary;
  warehouse: WarehouseSummary;
  activity: ProductionActivitySummary;
}

export interface JobOrderSummary {
  total: number;
  pendingMat: number;
  matIssued: number;
  inProduction: number;
}

export interface MoldingSummary {
  totalRolls: number;
  totalBoxes: number;
}

export interface WarehouseSummary {
  totalBoxes: number;
  totalPieces: number;
  productCount: number;
}

export interface ProductionActivitySummary {
  demoldJobCount: number;
  cuttingJobCount: number;
}

export interface ActiveProductionOrder {
  id: string;
  jobNo: string;
  productCode: string;
  materialCode?: string;
  productionDate: string;
  machineCode: string;
  shiftName: string;
  startTime: string;
  endTime: string;
}
