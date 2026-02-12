export interface JobOrderItem {
  jobNo: string;
  productCode: string;
  shortCode: string;
  quantity: number;
  orderDate: string;
  statusCode: string;
  statusName: string;
}

export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

export interface JobOrderFilterParams {
  jobNo?: string;
  productCode?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}
