"use client";
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { authService } from "@/services/authService";
import type { UserInfo, ModuleItem, LoginResponse } from "@/types/auth";

interface AuthContextType {
  user: UserInfo | null;
  modules: ModuleItem[];
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (usernameOrEmail: string, password: string, forceLogin?: boolean) => Promise<LoginResponse | null>;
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

const HEARTBEAT_INTERVAL = 3 * 60 * 1000; // 3 minutes

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isAuthenticated = !!user;

  const stopHeartbeat = useCallback(() => {
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
  }, []);

  const startHeartbeat = useCallback(() => {
    stopHeartbeat();
    heartbeatRef.current = setInterval(async () => {
      try {
        await authService.heartbeat();
      } catch {
        // Session may have been revoked — interceptor will handle redirect
      }
    }, HEARTBEAT_INTERVAL);
  }, [stopHeartbeat]);

  const login = async (usernameOrEmail: string, password: string, forceLogin: boolean = false): Promise<LoginResponse | null> => {
    const response = await authService.login(usernameOrEmail, password, forceLogin);
    const data = response.data.data!;

    // If there's an active session conflict, return the data without setting auth state
    if (data.hasActiveSession) {
      return data;
    }

    localStorage.setItem("tpcs-token", data.token!);
    document.cookie = "tpcs-auth=true; path=/";
    setUser(data.user!);
    setModules(data.modules);
    startHeartbeat();
    return null;
  };

  const logout = useCallback(async () => {
    stopHeartbeat();
    try {
      await authService.logout();
    } catch {
      // Ignore errors — we're logging out anyway
    }
    localStorage.removeItem("tpcs-token");
    document.cookie = "tpcs-auth=; path=/; max-age=0";
    setUser(null);
    setModules([]);
    window.location.href = "/signin";
  }, [stopHeartbeat]);

  // On mount: try to restore session from JWT
  useEffect(() => {
    const refreshAuth = async () => {
      const token = localStorage.getItem("tpcs-token");
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const response = await authService.getMe();
        const data = response.data.data!;
        // Update token (refreshed)
        localStorage.setItem("tpcs-token", data.token!);
        document.cookie = "tpcs-auth=true; path=/";
        setUser(data.user!);
        setModules(data.modules);
        startHeartbeat();
      } catch {
        // Token invalid/expired
        localStorage.removeItem("tpcs-token");
        document.cookie = "tpcs-auth=; path=/; max-age=0";
      } finally {
        setIsLoading(false);
      }
    };

    refreshAuth();

    return () => stopHeartbeat();
  }, [startHeartbeat, stopHeartbeat]);

  return (
    <AuthContext.Provider value={{ user, modules, isAuthenticated, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
