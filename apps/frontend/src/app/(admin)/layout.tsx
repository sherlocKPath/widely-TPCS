"use client";

import { useAuth } from "@/context/AuthContext";
import { useSidebar } from "@/context/SidebarContext";
import { findModuleByPath } from "@/hooks/usePermission";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import { useRouter, usePathname } from "next/navigation";
import React, { useEffect } from "react";

// Paths that don't require module-level isAccess check (always accessible when authenticated)
const OPEN_PATHS = ["/dashboard", "/profile"];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();
  const { isAuthenticated, isLoading, modules } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Redirect to signin if not authenticated after loading completes
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      document.cookie = "tpcs-auth=; path=/; max-age=0";
      window.location.href = "/signin";
    }
  }, [isLoading, isAuthenticated]);

  // Route guard: redirect to dashboard if user has no isAccess for this path
  useEffect(() => {
    if (isLoading || !isAuthenticated) return;
    if (OPEN_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))) return;

    const mod = findModuleByPath(modules, pathname);
    // Only block if the module exists in the system but user has no access
    if (mod && !mod.permissions.isAccess) {
      router.replace("/dashboard");
    }
  }, [isLoading, isAuthenticated, pathname, modules, router]);

  // Show loading while auth is being verified
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-brand-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  // Dynamic class for main content margin based on sidebar state
  const mainContentMargin = isMobileOpen
    ? "ml-0"
    : isExpanded || isHovered
    ? "lg:ml-[290px]"
    : "lg:ml-[90px]";

  return (
    <div className="min-h-screen xl:flex">
      {/* Sidebar and Backdrop */}
      <AppSidebar />
      <Backdrop />
      {/* Main Content Area */}
      <div
        className={`flex-1 transition-all  duration-300 ease-in-out ${mainContentMargin}`}
      >
        {/* Header */}
        <AppHeader />
        {/* Page Content */}
        <div className="mx-auto">{children}</div>
      </div>
    </div>
  );
}
