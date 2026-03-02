import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type {
  MoldingVsMaterialReport,
  DemoldVsWarehouseReport,
  ReportFilterParams,
} from "@/types/report";

export const reportService = {
  getMoldingVsMaterial: (params?: ReportFilterParams) =>
    api.get<ApiResponse<MoldingVsMaterialReport>>("/reports/molding-vs-material", { params }),

  getDemoldVsWarehouse: (params?: ReportFilterParams) =>
    api.get<ApiResponse<DemoldVsWarehouseReport>>("/reports/demold-vs-warehouse", { params }),
};
