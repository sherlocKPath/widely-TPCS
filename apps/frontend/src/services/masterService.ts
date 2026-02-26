import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { JobStatusOption, LocationOption } from "@/types/master";

export const masterService = {
  getJobStatuses: () =>
    api.get<ApiResponse<JobStatusOption[]>>("/master/job-statuses"),
  getLocations: () =>
    api.get<ApiResponse<LocationOption[]>>("/master/locations"),
};
