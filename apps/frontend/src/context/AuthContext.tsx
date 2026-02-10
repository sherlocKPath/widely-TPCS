"use client";
import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import type { UserInfo, ModuleItem, ApiResponse, LoginResponse } from "@/types/auth";

interface AuthContextType {
  user: UserInfo | null;
  modules: ModuleItem[];
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (usernameOrEmail: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user;

  const login = async (usernameOrEmail: string, password: string) => {
    const response = await api.post<ApiResponse<LoginResponse>>("/auth/login", {
      usernameOrEmail,
      password,
    });

    const data = response.data.data!;
    localStorage.setItem("tpcs-token", data.token);
    document.cookie = "tpcs-auth=true; path=/";
    setUser(data.user);
    setModules(data.modules);
  };

  const logout = useCallback(() => {
    localStorage.removeItem("tpcs-token");
    document.cookie = "tpcs-auth=; path=/; max-age=0";
    setUser(null);
    setModules([]);
    window.location.href = "/signin";
  }, []);

  // On mount: try to restore session from JWT
  useEffect(() => {
    const refreshAuth = async () => {
      const token = localStorage.getItem("tpcs-token");
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const response = await api.get<ApiResponse<LoginResponse>>("/auth/me");
        const data = response.data.data!;
        // Update token (refreshed)
        localStorage.setItem("tpcs-token", data.token);
        document.cookie = "tpcs-auth=true; path=/";
        setUser(data.user);
        setModules(data.modules);
      } catch {
        // Token invalid/expired
        localStorage.removeItem("tpcs-token");
        document.cookie = "tpcs-auth=; path=/; max-age=0";
      } finally {
        setIsLoading(false);
      }
    };

    refreshAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ user, modules, isAuthenticated, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
