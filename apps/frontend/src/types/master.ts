export interface JobStatusOption {
  statusCode: string;
  statusName: string;
  displayOrder: number;
  isActive: boolean;
}

export interface ProductLookupDto {
  productCode: string;
  productName: string;
  shortName: string | null;
}

export interface StockLocationLookupDto {
  locationCode: string;
  locationName: string | null;
}

export interface InventoryLocationLookupDto {
  locationCode: string;
  locationName: string | null;
  totalStockQty: number;
}

export interface InventoryLotLookupDto {
  lotNo: string;
  seqNo: string | null;
  currentStockQty: number | null;
}

export interface LocationOption {
  locationCode: string;
  locationName: string;
}

export interface ShiftLookupItem {
  id: number;
  name: string;
  startTime: string;
  endTime: string;
}

export interface MachineLookupItem {
  id: number;
  machineCode: string;
  machineName: string | null;
}
