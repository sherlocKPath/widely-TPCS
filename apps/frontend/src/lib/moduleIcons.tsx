import React from "react";
import {
  BoxCubeIcon,
  GridIcon,
  BoxIcon,
  PageIcon,
  DocsIcon,
  LockIcon,
  UserCircleIcon,
  ListIcon,
  TableIcon,
  TaskIcon,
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
  FileSpreadsheet, BarChart, PieChart,
} from "lucide-react";

// ─── Icon registry ───────────────────────────────────────────────────────────
// Key = value stored in DB icon column → add here when new icons are needed
export const iconMap: Record<string, React.ReactNode> = {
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
  PieChart: <PieChart />,
};

export const DEFAULT_ICON = <GridIcon />;

// ─── Smart icon override ─────────────────────────────────────────────────────
// Helper to override icons based on code/path to avoid duplications from DB
export function getIconOverride(item: { code: string; title?: string | null; path?: string | null; icon?: string | null }): string {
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
      return "PieChart"; // ใช้ PieChart จาก lucide-react เพื่อให้สไตล์ตรงกัน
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

// ─── Convenience resolver ────────────────────────────────────────────────────
// Resolves a module item to its final React icon node
export function resolveIcon(item: { code: string; title?: string | null; path?: string | null; icon?: string | null }): React.ReactNode {
  const key = getIconOverride(item);
  return iconMap[key] ?? DEFAULT_ICON;
}
