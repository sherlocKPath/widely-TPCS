export interface DemoldFilterParams {
  jobNo?: string;
  productCode?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

export interface DemoldItemSummaryDto {
  id: string;
  jobNo: string | null;
  productCode: string;
  productShortName: string | null;
  packSizeCode: string | null;
  packSizeAmount: number;
  staffCount: number;
  totalQty: number;
}

export interface DemoldListDto {
  id: string;
  demoldDate: string;
  startTime: string;
  endTime: string;
  remark: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  itemCount: number;
  staffCount: number;
  totalQty: number;
  items: DemoldItemSummaryDto[];
}
