export interface ProductOption {
  productCode: string;
  productName: string;
  productShortName: string | null;
}

export interface PackSizeListItem {
  id: string;
  productCode: string;
  productName: string | null;
  productShortName: string | null;
  packSizeCode: string | null;
  packSizeDesc: string | null;
  amount: number | null;
  packAmount: number | null;
}

export interface CreatePackSizeRequest {
  productCode: string;
  packSizeCode: string;
  packSizeDesc: string;
  amount: number | null;
  packAmount: number | null;
}

export interface UpdatePackSizeRequest {
  packSizeCode?: string;
  packSizeDesc?: string;
  amount?: number | null;
  packAmount?: number | null;
}

export interface PackSizeUsage {
  demoldId: string;
  demoldDate: string; // ISO YYYY-MM-DD
  shiftName: string | null;
  jobNo: string | null;
  productCode: string;
  totalQty: number;
}
