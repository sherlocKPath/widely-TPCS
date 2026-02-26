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
};

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string; icon?: React.ReactNode }[];
};

function modulesToNavItems(modules: ModuleItem[]): NavItem[] {
  return modules.map((mod) => {
    let icon = iconMap[mod.icon ?? ""] ?? <GridIcon />;

    // Override warehouse icon to avoid duplication with production
    if (mod.title === "Warehouse" || mod.title === "คลังสินค้า" || mod.code?.toLowerCase().includes("warehouse")) {
      icon = <Warehouse />;
    }

    const nav: NavItem = {
      name: mod.title ?? mod.code,
      icon,
    };

    if (mod.children.length > 0) {
      nav.subItems = mod.children.map((child) => {
        let childIcon = iconMap[child.icon ?? ""] ?? icon;

        const title = (child.title || child.code || "").toLowerCase();

        // Custom overrides for Production and related submenus
        if (title.includes("job") || title.includes("สั่งผลิต")) {
          childIcon = <Package />;
        } else if (title.includes("material") || title.includes("วัตถุดิบ")) {
          childIcon = <ClipboardList />;
        } else if (title.includes("molding") || title.includes("ขึ้นรูป")) {
          childIcon = <Layers />;
        } else if (title.includes("cutting") || title.includes("ตัด")) {
          childIcon = <Scissors />;
        } else if (title.includes("demold") || title.includes("แกะพิมพ์")) {
          childIcon = <PackageOpen />;
        }
        // Master Data overrides
        else if (title.includes("product") || title.includes("สินค้า")) {
          childIcon = <Box />;
        } else if (title.includes("machine") || title.includes("เครื่องจักร")) {
          childIcon = <Cpu />;
        } else if (title.includes("vendor") || title.includes("ผู้จำหน่าย") || title.includes("supplier")) {
          childIcon = <Truck />;
        } else if (title.includes("staff") || title.includes("พนักงาน")) {
          childIcon = <Users />;
        } else if (title.includes("unit") || title.includes("หน่วย") || title.includes("pack") || title.includes("บรรจุ")) {
          childIcon = <Tags />;
        }
        // Permission / Settings overrides
        else if (title.includes("user") || title.includes("ผู้ใช้")) {
          childIcon = <UserCog />;
        } else if (title.includes("role") || title.includes("สิทธิ์") || title.includes("บทบาท")) {
          childIcon = <Shield />;
        } else if (title.includes("shift") || title.includes("กะ")) {
          childIcon = <LayoutDashboard />;
        }

        return {
          name: child.title ?? child.code,
          path: child.path ?? "/",
          icon: childIcon,
        };
      });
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

  // Build nav items from modules, split by moduleType
  const { navItems, othersItems } = useMemo(() => {
    const mainModules = modules.filter((m) => m.moduleType === "main");
    const settingsModules = modules.filter((m) => m.moduleType === "settings");
    return {
      navItems: modulesToNavItems(mainModules),
      othersItems: modulesToNavItems(settingsModules),
    };
  }, [modules]);

  useEffect(() => {
    fetch("http://localhost:5002/api/version")
      .then((res) => res.json())
      .then((data) => setAppVersion(data.version))
      .catch(() => setAppVersion(null));
  }, []);

  const renderMenuItems = (
    items: NavItem[],
    menuType: "main" | "others"
  ) => (
    <ul className="flex flex-col gap-4">
      {items.map((nav, index) => (
        <li key={nav.name}>
          {nav.subItems ? (
            <button
              onClick={() => handleSubmenuToggle(index, menuType)}
              className={`menu-item group  ${openSubmenu?.type === menuType && openSubmenu?.index === index
                ? "menu-item-active"
                : "menu-item-inactive"
                } cursor-pointer ${!isExpanded && !isHovered
                  ? "lg:justify-center"
                  : "lg:justify-start"
                }`}
            >
              {openSubmenu?.type === menuType && openSubmenu?.index === index && (
                <span className="absolute left-0 h-6 w-1.5 rounded-r-full bg-yellow-400 shadow-[0_0_10px_#facc15]" />
              )}
              <span
                className={` ${openSubmenu?.type === menuType && openSubmenu?.index === index
                  ? "menu-item-icon-active"
                  : "menu-item-icon-inactive"
                  }`}
              >
                {nav.icon}
              </span>
              {(isExpanded || isHovered || isMobileOpen) && (
                <span className={`menu-item-text`}>{nav.name}</span>
              )}
              {(isExpanded || isHovered || isMobileOpen) && (
                <ChevronDownIcon
                  className={`ml-auto w-5 h-5 transition-transform duration-200  ${openSubmenu?.type === menuType &&
                    openSubmenu?.index === index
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
                className={`menu-item group ${isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
                  }`}
              >
                {isActive(nav.path) && (
                  <span className="absolute left-0 h-6 w-1.5 rounded-r-full bg-yellow-400 shadow-[0_0_10px_#facc15]" />
                )}
                <span
                  className={`${isActive(nav.path)
                    ? "menu-item-icon-active"
                    : "menu-item-icon-inactive"
                    }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && (
                  <span className={`menu-item-text`}>{nav.name}</span>
                )}
              </Link>
            )
          )}
          {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
            <div
              ref={(el) => {
                subMenuRefs.current[`${menuType}-${index}`] = el;
              }}
              className="overflow-hidden transition-all duration-300"
              style={{
                height:
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? `${subMenuHeight[`${menuType}-${index}`]}px`
                    : "0px",
              }}
            >
              <ul className="mt-2 space-y-1 ml-7">
                {nav.subItems.map((subItem) => (
                  <li key={subItem.name}>
                    <Link
                      href={subItem.path}
                      className={`menu-dropdown-item flex items-center gap-3 ${isActive(subItem.path)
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

  const [openSubmenu, setOpenSubmenu] = useState<{
    type: "main" | "others";
    index: number;
  } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>(
    {}
  );
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const isActive = useCallback(
    (path: string) => path === pathname,
    [pathname]
  );

  useEffect(() => {
    let submenuMatched = false;
    (["main", "others"] as const).forEach((menuType) => {
      const items = menuType === "main" ? navItems : othersItems;
      items.forEach((nav, index) => {
        if (nav.subItems) {
          nav.subItems.forEach((subItem) => {
            if (isActive(subItem.path)) {
              setOpenSubmenu({
                type: menuType,
                index,
              });
              submenuMatched = true;
            }
          });
        }
      });
    });

    if (!submenuMatched) {
      setOpenSubmenu(null);
    }
  }, [pathname, isActive, navItems, othersItems]);

  useEffect(() => {
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prevHeights) => ({
          ...prevHeights,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: "main" | "others") => {
    setOpenSubmenu((prevOpenSubmenu) => {
      if (
        prevOpenSubmenu &&
        prevOpenSubmenu.type === menuType &&
        prevOpenSubmenu.index === index
      ) {
        return null;
      }
      return { type: menuType, index };
    });
  };

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 left-0 bg-brand-900 text-white h-screen transition-all duration-300 ease-in-out z-50 border-r border-white/10
        ${isExpanded || isMobileOpen
          ? "w-[290px]"
          : isHovered
            ? "w-[290px]"
            : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Logo Section */}
      <div
        className={`flex flex-col items-center border-b border-white/5 pt-8 pb-6 ${!isExpanded && !isHovered && !isMobileOpen ? "px-4" : "px-6"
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
            {navItems.length > 0 && (
              <div>
                <h2
                  className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${!isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                    }`}
                >
                  {isExpanded || isHovered || isMobileOpen ? (
                    "Menu"
                  ) : (
                    <HorizontaLDots />
                  )}
                </h2>
                {renderMenuItems(navItems, "main")}
              </div>
            )}

            {othersItems.length > 0 && (
              <div className="">
                <h2
                  className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${!isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                    }`}
                >
                  {isExpanded || isHovered || isMobileOpen ? (
                    "Settings"
                  ) : (
                    <HorizontaLDots />
                  )}
                </h2>
                {renderMenuItems(othersItems, "others")}
              </div>
            )}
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
