export interface CuttingFilterParams {
  jobNo?: string;
  productCode?: string;
  machineCode?: string;
  shift?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

export interface CuttingListDto {
  id: string;
  jobNo: string;
  productCode: string;
  productShortName: string | null;
  machineCode: string;
  mfgDate: string;
  startTime: string;
  endTime: string;
  shift: string;
  totalA: number;
  totalB: number;
  createdBy: string | null;
  updatedBy: string | null;
}
