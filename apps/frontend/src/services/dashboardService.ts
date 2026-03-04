import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { DashboardSummary } from "@/types/dashboard";

export const dashboardService = {
  getSummary: (date?: string) =>
    api.get<ApiResponse<DashboardSummary>>(
      "/dashboard/summary",
      date ? { params: { date } } : undefined,
    ),
};
