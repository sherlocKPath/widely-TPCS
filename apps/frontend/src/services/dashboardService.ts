import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { ActiveProductionOrder, DashboardSummary } from "@/types/dashboard";

export const dashboardService = {
  getSummary: (date?: string) =>
    api.get<ApiResponse<DashboardSummary>>(
      "/dashboard/summary",
      date ? { params: { date } } : undefined,
    ),

  getActiveProductions: () =>
    api.get<ApiResponse<ActiveProductionOrder[]>>(
      "/dashboard/active-productions",
    ),
};
