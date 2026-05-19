import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type {
  JobStatusOption,
  ProductLookupDto,
  StockLocationLookupDto,
  InventoryLocationLookupDto,
  InventoryLotLookupDto,
  LocationOption,
  ShiftLookupItem,
  MachineLookupItem,
} from "@/types/master";


export const masterService = {
  getJobStatuses: () =>
    api.get<ApiResponse<JobStatusOption[]>>("/master/job-statuses"),

  getProductLookup: (search?: string) =>
    api.get<ApiResponse<ProductLookupDto[]>>("/master/products/lookup", {
      params: search ? { search } : undefined,
    }),

  getStockLocationLookup: (search?: string) =>
    api.get<ApiResponse<StockLocationLookupDto[]>>(
      "/master/stock-locations/lookup",
      {
        params: search ? { search } : undefined,
      }
    ),

  getInventoryLocationLookup: (itemCode: string) =>
    api.get<ApiResponse<InventoryLocationLookupDto[]>>(
      "/master/inventory-locations/lookup",
      {
        params: { itemCode },
      }
    ),

  getInventoryLotLookup: (productCode: string, locationCode?: string) =>
    api.get<ApiResponse<InventoryLotLookupDto[]>>(
      "/master/inventory-lots/lookup",
      {
        params: { productCode, ...(locationCode ? { locationCode } : {}) },
      }
    ),
  getLocations: () =>
    api.get<ApiResponse<LocationOption[]>>("/master/locations"),

  getLocationsByItemCode: (itemCode: string) =>
    api.get<ApiResponse<LocationOption[]>>("/master/locations/by-item", {
      params: { itemCode },
    }),

  getShifts: () =>
    api.get<ApiResponse<ShiftLookupItem[]>>("/master/shifts"),

  getMachines: (type?: string) =>
    api.get<ApiResponse<MachineLookupItem[]>>("/master/machines", {
      params: type ? { type } : undefined,
    }),
};
