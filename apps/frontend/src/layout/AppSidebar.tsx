"use client";
import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import Link from "next/link";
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
  Users, UserCog, Shield, LayoutDashboard, Cpu, Truck, Box, Tags
} from "lucide-react";
import type { ModuleItem } from "@/types/auth";

// Map icon name strings from DB to React icon components
// Add new icons here when needed, then store the key name in the DB icon column
const iconMap: Record<string, React.ReactNode> = {
  // Custom icons
  GridIcon:       <GridIcon />,
  BoxCubeIcon:    <BoxCubeIcon />,
  BoxIcon:        <BoxIcon />,
  PageIcon:       <PageIcon />,
  DocsIcon:       <DocsIcon />,
  LockIcon:       <LockIcon />,
  UserCircleIcon: <UserCircleIcon />,
  ListIcon:       <ListIcon />,
  TableIcon:      <TableIcon />,
  TaskIcon:       <TaskIcon />,
  GroupIcon:      <GroupIcon />,
  FolderIcon:     <FolderIcon />,
  FileIcon:       <FileIcon />,
  BoltIcon:       <BoltIcon />,
  PlugInIcon:     <PlugInIcon />,
  PieChartIcon:   <PieChartIcon />,
  BoxIconLine:    <BoxIconLine />,
  TimeIcon:       <TimeIcon />,
  // Lucide icons
  Package:        <Package />,
  ClipboardList:  <ClipboardList />,
  Layers:         <Layers />,
  Scissors:       <Scissors />,
  PackageOpen:    <PackageOpen />,
  Warehouse:      <Warehouse />,
  Users:          <Users />,
  UserCog:        <UserCog />,
  Shield:         <Shield />,
  LayoutDashboard:<LayoutDashboard />,
  Cpu:            <Cpu />,
  Truck:          <Truck />,
  Box:            <Box />,
  Tags:           <Tags />,
};

// Normalize DB module_type values → sidebar group key
// Handles all existing DB values without requiring DB changes
const TYPE_TO_GROUP: Record<string, string> = {
  main:       "main",
  production: "main",
  warehouse:  "main",
  report:     "report",
  settings:   "settings",
  master:     "settings",
  permission: "settings",
};

// Config: label and display order per sidebar group key
const MODULE_GROUP_CONFIG: Record<string, { label: string; order: number }> = {
  main:     { label: "Menu",     order: 1 },
  report:   { label: "Reports",  order: 2 },
  settings: { label: "Settings", order: 3 },
};

// Resolve which sidebar group a top-level module belongs to.
// If parent moduleType is NULL, derive from first child's moduleType.
function resolveGroup(mod: ModuleItem): string {
  const raw = mod.moduleType ?? mod.children[0]?.moduleType ?? "main";
  return TYPE_TO_GROUP[raw] ?? "main";
}

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string; icon?: React.ReactNode }[];
};

type NavGroup = {
  type: string;
  label: string;
  items: NavItem[];
};

const DEFAULT_ICON = <GridIcon />;

function modulesToNavItems(modules: ModuleItem[]): NavItem[] {
  return modules.map((mod) => {
    const nav: NavItem = {
      name: mod.title ?? mod.code,
      icon: iconMap[mod.icon ?? ""] ?? DEFAULT_ICON,
    };

    if (mod.children.length > 0) {
      nav.subItems = mod.children.map((child) => ({
        name: child.title ?? child.code,
        path: child.path ?? "/",
        icon: iconMap[child.icon ?? ""] ?? DEFAULT_ICON,
      }));
    } else {
      nav.path = mod.path ?? "/";
    }

    return nav;
  });
}

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const { modules } = useAuth();
  const pathname = usePathname();
  const [appVersion, setAppVersion] = useState<string | null>(null);

  const [openSubmenu, setOpenSubmenu] = useState<{ type: string; index: number } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Group modules by moduleType, sort by config order, convert to NavItems
  const navGroups = useMemo((): NavGroup[] => {
    const groupMap = new Map<string, ModuleItem[]>();
    modules.forEach((m) => {
      const type = resolveGroup(m);
      if (!groupMap.has(type)) groupMap.set(type, []);
      groupMap.get(type)!.push(m);
    });

    return Array.from(groupMap.entries())
      .sort(([a], [b]) => {
        const orderA = MODULE_GROUP_CONFIG[a]?.order ?? 99;
        const orderB = MODULE_GROUP_CONFIG[b]?.order ?? 99;
        return orderA - orderB;
      })
      .map(([type, mods]) => ({
        type,
        label: MODULE_GROUP_CONFIG[type]?.label ?? type,
        items: modulesToNavItems(mods),
      }));
  }, [modules]);

  useEffect(() => {
    fetch("http://localhost:5002/api/version")
      .then((res) => res.json())
      .then((data) => setAppVersion(data.version))
      .catch(() => setAppVersion(null));
  }, []);

  const isActive = useCallback(
    (path: string) => path === pathname,
    [pathname]
  );

  // Auto-open submenu for the current path
  useEffect(() => {
    let matched = false;
    navGroups.forEach(({ type, items }) => {
      items.forEach((nav, index) => {
        if (nav.subItems) {
          nav.subItems.forEach((subItem) => {
            if (isActive(subItem.path)) {
              setOpenSubmenu({ type, index });
              matched = true;
            }
          });
        }
      });
    });
    if (!matched) setOpenSubmenu(null);
  }, [pathname, isActive, navGroups]);

  useEffect(() => {
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prev) => ({
          ...prev,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, type: string) => {
    setOpenSubmenu((prev) => {
      if (prev && prev.type === type && prev.index === index) return null;
      return { type, index };
    });
  };

  const renderMenuItems = (items: NavItem[], groupType: string) => (
    <ul className="flex flex-col gap-4">
      {items.map((nav, index) => (
        <li key={nav.name}>
          {nav.subItems ? (
            <button
              onClick={() => handleSubmenuToggle(index, groupType)}
              className={`menu-item group  ${
                openSubmenu?.type === groupType && openSubmenu?.index === index
                  ? "menu-item-active"
                  : "menu-item-inactive"
              } cursor-pointer ${
                !isExpanded && !isHovered ? "lg:justify-center" : "lg:justify-start"
              }`}
            >
              {openSubmenu?.type === groupType && openSubmenu?.index === index && (
                <span className="absolute left-0 h-6 w-1.5 rounded-r-full bg-yellow-400 shadow-[0_0_10px_#facc15]" />
              )}
              <span
                className={` ${
                  openSubmenu?.type === groupType && openSubmenu?.index === index
                    ? "menu-item-icon-active"
                    : "menu-item-icon-inactive"
                }`}
              >
                {nav.icon}
              </span>
              {(isExpanded || isHovered || isMobileOpen) && (
                <span className="menu-item-text">{nav.name}</span>
              )}
              {(isExpanded || isHovered || isMobileOpen) && (
                <ChevronDownIcon
                  className={`ml-auto w-5 h-5 transition-transform duration-200 ${
                    openSubmenu?.type === groupType && openSubmenu?.index === index
                      ? "rotate-180 text-brand-300"
                      : ""
                  }`}
                />
              )}
            </button>
          ) : (
            nav.path && (
              <Link
                href={nav.path}
                className={`menu-item group ${
                  isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
                }`}
              >
                {isActive(nav.path) && (
                  <span className="absolute left-0 h-6 w-1.5 rounded-r-full bg-yellow-400 shadow-[0_0_10px_#facc15]" />
                )}
                <span
                  className={`${
                    isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"
                  }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && (
                  <span className="menu-item-text">{nav.name}</span>
                )}
              </Link>
            )
          )}
          {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
            <div
              ref={(el) => {
                subMenuRefs.current[`${groupType}-${index}`] = el;
              }}
              className="overflow-hidden transition-all duration-300"
              style={{
                height:
                  openSubmenu?.type === groupType && openSubmenu?.index === index
                    ? `${subMenuHeight[`${groupType}-${index}`]}px`
                    : "0px",
              }}
            >
              <ul className="mt-2 space-y-1 ml-7">
                {nav.subItems.map((subItem) => (
                  <li key={subItem.name}>
                    <Link
                      href={subItem.path}
                      className={`menu-dropdown-item flex items-center gap-3 ${
                        isActive(subItem.path)
                          ? "menu-dropdown-item-active"
                          : "menu-dropdown-item-inactive"
                      }`}
                    >
                      {isActive(subItem.path) && (
                        <span className="absolute left-0 ml-1 h-4 w-1 rounded-full bg-yellow-400" />
                      )}
                      {subItem.icon && (
                        <span className="flex items-center justify-center w-4 h-4 opacity-70">
                          {subItem.icon}
                        </span>
                      )}
                      <span>{subItem.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 left-0 bg-brand-900 text-white h-screen transition-all duration-300 ease-in-out z-50 border-r border-white/10
        ${isExpanded || isMobileOpen ? "w-[290px]" : isHovered ? "w-[290px]" : "w-[90px]"}
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Logo Section */}
      <div
        className={`flex flex-col items-center border-b border-white/5 pt-8 pb-6 ${
          !isExpanded && !isHovered && !isMobileOpen ? "px-4" : "px-6"
        }`}
      >
        <Link href="/">
          {isExpanded || isHovered || isMobileOpen ? (
            <div className="flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-[2rem] border border-white/10 bg-white p-3 shadow-xl transition-transform hover:scale-105 aspect-[2/1]">
              <img
                src="https://www.thepvimol.co.th/wp-content/uploads/2025/07/thepvimol-logo.png"
                alt="Thepvimol Logo"
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-lg">
              <img
                src="/images/logo/logo-icon.svg"
                alt="Thepvimol"
                className="h-full w-full object-contain"
              />
            </div>
          )}
        </Link>
      </div>

      <div className="flex flex-col p-6 overflow-y-auto duration-300 ease-linear no-scrollbar flex-1">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            {navGroups.map(({ type, label, items }) => (
              <div key={type}>
                <h2
                  className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${
                    !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
                  }`}
                >
                  {isExpanded || isHovered || isMobileOpen ? label : <HorizontaLDots />}
                </h2>
                {renderMenuItems(items, type)}
              </div>
            ))}
          </div>
        </nav>
      </div>

      <div className="border-t border-white/5 bg-[#00152b] p-6 text-center text-[8px] font-black uppercase tracking-[0.3em] text-slate-500">
        {isExpanded || isHovered || isMobileOpen
          ? `Thepvimol Production v${appVersion ?? "1.0"}`
          : `v${appVersion ?? "1.0"}`}
      </div>
    </aside>
  );
};

export default AppSidebar;
