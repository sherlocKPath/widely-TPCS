import api from "@/lib/api";
import type { ApiResponse, LoginResponse } from "@/types/auth";

export const authService = {
  login: (usernameOrEmail: string, password: string, forceLogin: boolean = false) =>
    api.post<ApiResponse<LoginResponse>>("/auth/login", { usernameOrEmail, password, forceLogin }),

  getMe: () =>
    api.get<ApiResponse<LoginResponse>>("/auth/me"),

  logout: () =>
    api.post("/auth/logout"),

  heartbeat: () =>
    api.post("/auth/heartbeat"),
};
