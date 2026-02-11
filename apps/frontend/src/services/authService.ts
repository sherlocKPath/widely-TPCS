import api from "@/lib/api";
import type { ApiResponse, LoginResponse } from "@/types/auth";

export const authService = {
  login: (usernameOrEmail: string, password: string) =>
    api.post<ApiResponse<LoginResponse>>("/auth/login", { usernameOrEmail, password }),

  getMe: () =>
    api.get<ApiResponse<LoginResponse>>("/auth/me"),
};
