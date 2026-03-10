"use client";
import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import logoFull from "@/assets/images/thepvimol-logo.png"; // 32KB Circle logo
import thepvimolLogo from "@/assets/images/logo.png"; // 77KB Full logo
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import { useAuth } from "../context/AuthContext";
import {
  BoxCubeIcon,
  ChevronDownIcon,
  GridIcon,
  HorizontaLDots,
  ListIcon,
  PageIcon,
  TableIcon,
  UserCircleIcon,
  BoxIcon,
  TaskIcon,
  LockIcon,
  DocsIcon,
  GroupIcon,
  FolderIcon,
  FileIcon,
  BoltIcon,
  PlugInIcon,
  PieChartIcon,
  BoxIconLine,
  TimeIcon,
} from "../icons/index";
import {
  Package, ClipboardList, Layers, Scissors, PackageOpen, Warehouse,
  Users, UserCog, Shield, LayoutDashboard, Cpu, Truck, Box, Tags,
  FileSpreadsheet, BarChart
} from "lucide-react";
import type { ModuleItem } from "@/types/auth";

// ─── Icon registry ───────────────────────────────────────────────────────────
// Key = value stored in DB icon column → add here when new icons are needed
const iconMap: Record<string, React.ReactNode> = {
  GridIcon: <GridIcon />,
  BoxCubeIcon: <BoxCubeIcon />,
  BoxIcon: <BoxIcon />,
  PageIcon: <PageIcon />,
  DocsIcon: <DocsIcon />,
  LockIcon: <LockIcon />,
  UserCircleIcon: <UserCircleIcon />,
  ListIcon: <ListIcon />,
  TableIcon: <TableIcon />,
  TaskIcon: <TaskIcon />,
  GroupIcon: <GroupIcon />,
  FolderIcon: <FolderIcon />,
  FileIcon: <FileIcon />,
  BoltIcon: <BoltIcon />,
  PlugInIcon: <PlugInIcon />,
  PieChartIcon: <PieChartIcon />,
  BoxIconLine: <BoxIconLine />,
  TimeIcon: <TimeIcon />,
  Package: <Package />,
  ClipboardList: <ClipboardList />,
  Layers: <Layers />,
  Scissors: <Scissors />,
  PackageOpen: <PackageOpen />,
  Warehouse: <Warehouse />,
  Users: <Users />,
  UserCog: <UserCog />,
  Shield: <Shield />,
  LayoutDashboard: <LayoutDashboard />,
  Cpu: <Cpu />,
  Truck: <Truck />,
  Box: <Box />,
  Tags: <Tags />,
  FileSpreadsheet: <FileSpreadsheet />,
  BarChart: <BarChart />,
};


// ─── Types ────────────────────────────────────────────────────────────────────
type SubNavItem = {
  code: string;
  name: string;
  subTitle?: string;
  path: string;
  icon: React.ReactNode;
};

type NavItem = {
  code: string;
  name: string;
  subTitle?: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: SubNavItem[];
};

const DEFAULT_ICON = <GridIcon />;

// ─── Tree → NavItem converter ─────────────────────────────────────────────────
// Helper to override icons based on code/path to avoid duplications from DB
function getIconOverride(item: { code: string; title?: string | null; path?: string | null; icon?: string | null }): string {
  const code = item.code.toUpperCase();
  const path = item.path || "";
  const title = (item.title || "").toUpperCase();
  const defaultIcon = item.icon || "";

  // 1. Reports
  if (code.includes("REPORT") || path.includes("/report") || title.includes("REPORT") || title.includes("รายงาน")) {
    if (code.includes("WAREHOUSE") || path.includes("warehouse") || title.includes("คลัง") || title.includes("WAREHOUSE")) {
      return "FileSpreadsheet";
    }
    if (code.includes("PRODUCTION") || path.includes("production") || title.includes("ผลิต")) {
      return "PieChartIcon"; // แยก Production Report ให้ต่างออกไป
    }
    return "BarChart"; // Report หลัก
  }

  // 2. Warehouse
  if (code === "WAREHOUSE" || code === "WH" || code.startsWith("WH_") || path.includes("/warehouse") || title.includes("คลัง") || title.includes("WAREHOUSE")) {
    return "Warehouse";
  }

  // 3. Job Orders
  if (code.includes("JOB") || path.includes("job-order") || title.includes("JOB") || title.includes("สั่งผลิต")) {
    return "BoxIcon";
  }

  // 4. Production Main
  if (code === "PRODUCTION" || title === "PRODUCTION" || title === "ฝ่ายผลิต") {
    return "Package";
  }

  return defaultIcon;
}

// Backend already builds the tree via parentId (BuildModuleTree)
// Root modules (parentId=null) → head nav items
// Children (parentId!=null)    → sub nav items
function modulesToNavItems(modules: ModuleItem[]): NavItem[] {
  return modules.map((mod) => {
    const parentIconKey = getIconOverride(mod);

    const nav: NavItem = {
      code: mod.code,
      name: mod.title ?? mod.code,
      subTitle: mod.subTitle ?? undefined,
      icon: iconMap[parentIconKey] ?? DEFAULT_ICON,
    };

    if (mod.children.length > 0) {
      const sortedChildren = [...mod.children].sort((a, b) => (a.sort ?? 999) - (b.sort ?? 999));
      nav.subItems = sortedChildren.map((child) => {
        const childIconKey = getIconOverride(child);
        return {
          code: child.code,
          name: child.title ?? child.code,
          subTitle: child.subTitle ?? undefined,
          path: child.path ?? "/",
          icon: iconMap[childIconKey] ?? DEFAULT_ICON,
        };
      });
    } else {
      nav.path = mod.path ?? "/";
    }

    return nav;
  });
}

// ─── Component ────────────────────────────────────────────────────────────────
const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const { modules } = useAuth();
  const pathname = usePathname();
  const [appVersion, setAppVersion] = useState<string | null>(null);

  // Submenu open state — keyed by module code (unique from DB), supports multiple open
  const [openCodes, setOpenCodes] = useState<Set<string>>(new Set());
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Root modules sorted by sort field → flat list of nav items (tree already built by backend)
  const navItems = useMemo((): NavItem[] => {
    const sorted = [...modules].sort((a, b) => (a.sort ?? 999) - (b.sort ?? 999));
    return modulesToNavItems(sorted);
  }, [modules]);

  useEffect(() => {
    fetch("http://localhost:5005/api/version")
      .then((r) => r.json())
      .then((d) => setAppVersion(d.version))
      .catch(() => setAppVersion(null));
  }, []);

  const isActive = useCallback((path: string) => path === pathname, [pathname]);

  // Auto-open submenu that contains the active path (without closing others)
  useEffect(() => {
    navItems.forEach((nav) => {
      nav.subItems?.forEach((sub) => {
        if (isActive(sub.path)) {
          setOpenCodes((prev) => {
            if (prev.has(nav.code)) return prev;
            const next = new Set(prev);
            next.add(nav.code);
            return next;
          });
        }
      });
    });
  }, [pathname, isActive, navItems]);

  // Measure submenu height for smooth animation
  useEffect(() => {
    openCodes.forEach((code) => {
      if (subMenuRefs.current[code]) {
        setSubMenuHeight((prev) => ({
          ...prev,
          [code]: subMenuRefs.current[code]?.scrollHeight ?? 0,
        }));
      }
    });
  }, [openCodes]);

  const handleToggle = (code: string) =>
    setOpenCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code); else next.add(code);
      return next;
    });

  const sidebarVisible = isExpanded || isHovered || isMobileOpen;

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 left-0 bg-brand-900 text-white h-screen
        transition-all duration-300 ease-in-out z-50 border-r border-white/10
        ${isExpanded || isMobileOpen ? "w-[290px]" : isHovered ? "w-[290px]" : "w-[90px]"}
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Logo */}
      <div className={`flex flex-col items-center border-b border-white/5 pt-4 pb-3 ${!sidebarVisible ? "px-4" : "px-6"}`}>
        <Link href="/" className="flex w-full justify-center">
          {sidebarVisible ? (
            <div className="flex w-full max-w-[220px] cursor-pointer items-center justify-center transition-transform hover:scale-105">
              <img
                src={logoFull.src}
                alt="Thepvimol Logo"
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-lg p-2 transition-transform hover:scale-105 border border-slate-100 dark:border-white/5">
              <img
                src={thepvimolLogo.src}
                alt="Thepvimol Logo Circle"
                className="h-full w-full object-cover drop-shadow-sm"
              />
            </div>
          )}
        </Link>
      </div>

      {/* Nav */}
      <div className="flex flex-col px-4 py-6 overflow-y-auto no-scrollbar flex-1 gap-1">
        {!sidebarVisible && <HorizontaLDots className="mx-auto mb-4 text-gray-500" />}

        {navItems.map((nav: NavItem) => {
          const isOpen = openCodes.has(nav.code);
          const isLeafActive = nav.path ? isActive(nav.path) : false;

          return (
            <div key={nav.code}>
              {/* ── Parent / standalone item ── */}
              {nav.subItems ? (
                <button
                  onClick={() => handleToggle(nav.code)}
                  className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-3 transition-all duration-200
                    ${isOpen ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white"}
                    ${!sidebarVisible ? "justify-center" : ""}`}
                >
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-lg transition-colors
                    ${isOpen ? "text-brand-300" : "text-white/60"}`}>
                    {nav.icon}
                  </span>
                  {sidebarVisible && (
                    <>
                      <span className="flex flex-col items-start flex-1 min-w-0">
                        <span className="text-sm font-semibold leading-tight truncate">{nav.name}</span>
                        {nav.subTitle && (
                          <span className="text-[10px] text-white/40 leading-tight truncate">{nav.subTitle}</span>
                        )}
                      </span>
                      <ChevronDownIcon
                        className={`ml-auto h-4 w-4 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180 text-brand-300" : "text-white/30"}`}
                      />
                    </>
                  )}
                </button>
              ) : (
                nav.path && (
                  <Link
                    href={nav.path}
                    className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-3 transition-all duration-200
                      ${isLeafActive ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white"}
                      ${!sidebarVisible ? "justify-center" : ""}`}
                  >
                    {isLeafActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-yellow-400 shadow-[0_0_8px_#facc15]" />
                    )}
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-lg transition-colors
                      ${isLeafActive ? "text-brand-300" : "text-white/60"}`}>
                      {nav.icon}
                    </span>
                    {sidebarVisible && (
                      <span className="flex flex-col items-start flex-1 min-w-0">
                        <span className="text-sm font-semibold leading-tight truncate">{nav.name}</span>
                        {nav.subTitle && (
                          <span className="text-[10px] text-white/40 leading-tight truncate">{nav.subTitle}</span>
                        )}
                      </span>
                    )}
                  </Link>
                )
              )}

              {/* ── Sub-items ── */}
              {nav.subItems && sidebarVisible && (
                <div
                  ref={(el) => { subMenuRefs.current[nav.code] = el; }}
                  className="overflow-hidden transition-all duration-300"
                  style={{ height: isOpen ? `${subMenuHeight[nav.code] ?? 0}px` : "0px" }}
                >
                  <ul className="mt-1 flex flex-col gap-0.5 pb-1 pl-6">
                    {nav.subItems.map((sub: SubNavItem) => {
                      const subActive = isActive(sub.path);
                      return (
                        <li key={sub.code}>
                          <Link
                            href={sub.path}
                            className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 transition-all duration-150
                              ${subActive ? "bg-white/10 text-white" : "text-white/55 hover:bg-white/5 hover:text-white/90"}`}
                          >
                            {subActive && (
                              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-full bg-yellow-400 shadow-[0_0_6px_#facc15]" />
                            )}
                            <span className={`flex h-5 w-5 shrink-0 items-center justify-center text-sm
                              ${subActive ? "text-yellow-400" : "text-white/40"}`}>
                              {sub.icon}
                            </span>
                            <span className="flex flex-col min-w-0">
                              <span className="text-sm leading-tight truncate">{sub.name}</span>
                              {sub.subTitle && (
                                <span className="text-[10px] text-white/40 leading-tight truncate">{sub.subTitle}</span>
                              )}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Version */}
      <div className="border-t border-white/5 bg-[#00152b] px-6 py-4 text-center text-[8px] font-black uppercase tracking-[0.3em] text-slate-500">
        {sidebarVisible ? `Thepvimol Production v${appVersion ?? "1.0"}` : `v${appVersion ?? "1.0"}`}
      </div>
    </aside>
  );
};

export default AppSidebar;
