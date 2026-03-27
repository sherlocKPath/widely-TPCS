"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    Layers,
    Settings,
    Clock,
    Activity,
    Package,
    ArrowRight,
    BarChart3,
    Boxes,
    Warehouse,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { usePermission } from "@/hooks/usePermission";
import { resolveIcon } from "@/lib/moduleIcons";
import { dashboardService } from "@/services/dashboardService";
import { warehouseService } from "@/services/warehouseService";
import type { ActiveProductionOrder, DashboardSummary } from "@/types/dashboard";
import type { ModuleItem } from "@/types/auth";
import type { WarehouseDailySummaryItem } from "@/types/warehouse";

const SHORTCUT_COLORS = ["blue", "indigo", "orange", "emerald", "amber"] as const;

/** Flatten module tree → leaf modules that have a path and isAccess */
function flattenLeafModules(modules: ModuleItem[]): ModuleItem[] {
    const result: ModuleItem[] = [];
    for (const mod of modules) {
        if (mod.children.length > 0) {
            result.push(...flattenLeafModules(mod.children));
        } else if (mod.path && mod.permissions.isAccess) {
            result.push(mod);
        }
    }
    return result;
}

export default function DashboardContent() {
    const { modules } = useAuth();
    const moldingPerm = usePermission("/production/molding");
    const warehousePerm = usePermission("/warehouse");

    const [summary, setSummary] = useState<DashboardSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
    const [activeProductions, setActiveProductions] = useState<ActiveProductionOrder[]>([]);
    const [loadingActive, setLoadingActive] = useState(true);
    const [warehouseInbounds, setWarehouseInbounds] = useState<WarehouseDailySummaryItem[]>([]);
    const [loadingWarehouse, setLoadingWarehouse] = useState(true);

    // Quick Link order — กำหนดลำดับ path ที่ต้องการแสดง
    // path ที่ไม่อยู่ใน list จะถูกเรียงไว้ท้ายสุดตาม DB sort
    const QUICK_LINK_ORDER: string[] = [
        // Production flow
        "/production/job-orders",
        "/production/materials",
        "/production/cutting",
        "/production/molding",
        "/production/demold",
        // Warehouse
        "/warehouse",
        "/warehouse/outbound",
        // Reports
        "/reports/production-report",
        "/reports/warehouse-report",
        // Master Data
        "/master-data/machines",
        "/master-data/pack-size",
        "/master-data/shift",
        // Permission
        "/permission/staff",
        "/permission/users",
        "/permission/roles",
    ];

    const quickLinkModules = useMemo(() => {
        const leaves = flattenLeafModules(modules);
        return leaves
            .filter((m) => m.code.toUpperCase() !== "DASHBOARD" && m.path !== "/")
            .sort((a, b) => {
                const idxA = QUICK_LINK_ORDER.indexOf(a.path ?? "");
                const idxB = QUICK_LINK_ORDER.indexOf(b.path ?? "");
                const orderA = idxA >= 0 ? idxA : 999;
                const orderB = idxB >= 0 ? idxB : 999;
                return orderA !== orderB
                    ? orderA - orderB
                    : (a.sort ?? 999) - (b.sort ?? 999);
            });
    }, [modules]);

    const currentDate = new Intl.DateTimeFormat("th-TH", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(new Date());

    const fetchSummary = async () => {
        try {
            setLoading(true);
            const res = await dashboardService.getSummary();
            if (res.data.success && res.data.data) {
                setSummary(res.data.data);
                setLastUpdated(new Date());
            }
        } catch (err) {
            console.error("Dashboard fetch error:", err);
        } finally {
            setLoading(false);
        }
    };

    const fetchActiveProductions = async () => {
        try {
            setLoadingActive(true);
            const res = await dashboardService.getActiveProductions();
            if (res.data.success && res.data.data) {
                setActiveProductions(res.data.data);
            }
        } catch (err) {
            console.error("Active productions fetch error:", err);
        } finally {
            setLoadingActive(false);
        }
    };

    const fetchWarehouseInbound = async () => {
        try {
            setLoadingWarehouse(true);
            const today = new Date();
            const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
            const res = await warehouseService.getDailyInboundSummary({
                startDate: todayStr,
                endDate: todayStr,
                page: 1,
                pageSize: 20,
            });
            if (res.data.success && res.data.data) {
                setWarehouseInbounds(res.data.data.items ?? []);
            }
        } catch (err) {
            console.error("Warehouse inbound fetch error:", err);
        } finally {
            setLoadingWarehouse(false);
        }
    };

    useEffect(() => {
        fetchSummary();
        if (moldingPerm.canAccess) fetchActiveProductions();
        else setLoadingActive(false);
        if (warehousePerm.canAccess) fetchWarehouseInbound();
        else setLoadingWarehouse(false);
    }, [moldingPerm.canAccess, warehousePerm.canAccess]);

    const lastUpdatedTime = new Intl.DateTimeFormat("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
    }).format(lastUpdated);

    return (
        <div className="space-y-8 p-4 md:p-6 xl:p-8 animate-in fade-in duration-700">
            {/* --- 1. Header --- */}
            <div className="flex flex-row items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black uppercase tracking-tight text-slate-800 dark:text-white">
                        Dashboard
                    </h1>
                    {/* <p className="mt-1 font-bold text-slate-500 dark:text-gray-400">
                        ภาพรวมสถานะการทำงานประจำวัน :{" "}
                        <span className="text-blue-600">{currentDate}</span>
                    </p> */}
                </div>
                <div className="flex items-center gap-3">
                    {/* <button
                        onClick={fetchSummary}
                        disabled={loading}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                    >
                        <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                        รีเฟรช
                    </button> */}
                    <div className="flex items-center space-x-3 rounded-2xl border border-slate-100 bg-white p-2 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                        <div className="rounded-xl bg-blue-50 p-2 text-blue-600 dark:bg-blue-900/30">
                            <Clock size={20} />
                        </div>
                        <div className="pr-4">
                            <p className="text-[10px] font-black uppercase leading-none text-slate-400">
                                อัปเดตล่าสุด
                            </p>
                            <p className="text-sm font-black text-slate-700 dark:text-gray-200">{lastUpdatedTime} น.</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* --- 2. KPI Summary Cards
            <div>
                <h3 className="mb-4 ml-1 text-xs font-black uppercase tracking-[0.2em] text-slate-400">
                    Today&apos;s Summary
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <KpiCard
                        loading={loading}
                        icon={<BarChart3 size={22} />}
                        color="blue"
                        title="Job Orders"
                        label="งานที่ active ทั้งหมด"
                        main={summary?.jobOrders.total ?? 0}
                        mainUnit="งาน"
                        details={[
                            { label: "รอวัตถุดิบ", value: summary?.jobOrders.pendingMat ?? 0, unit: "งาน" },
                            { label: "เบิกแล้ว", value: summary?.jobOrders.matIssued ?? 0, unit: "งาน" },
                            { label: "อื่นๆ", value: summary?.jobOrders.inProduction ?? 0, unit: "งาน" },
                        ]}
                        href="/production/job-orders"
                    />
                    <KpiCard
                        loading={loading}
                        icon={<Activity size={22} />}
                        color="indigo"
                        title="Molding วันนี้"
                        label="ผลการขึ้นรูปประจำวัน"
                        main={summary?.molding.totalRolls ?? 0}
                        mainUnit="ม้วน"
                        details={[
                            { label: "กล่องที่ผลิตได้", value: summary?.molding.totalBoxes ?? 0, unit: "กล่อง" },
                        ]}
                        href="/production/molding"
                    />
                    <KpiCard
                        loading={loading}
                        icon={<Boxes size={22} />}
                        color="emerald"
                        title="Warehouse Inbound"
                        label="รับสินค้าเข้าคลังวันนี้"
                        main={summary?.warehouse.totalBoxes ?? 0}
                        mainUnit="กล่อง"
                        details={[
                            { label: "ชิ้นรวม", value: summary?.warehouse.totalPieces ?? 0, unit: "ชิ้น" },
                            { label: "รหัสสินค้า", value: summary?.warehouse.productCount ?? 0, unit: "รายการ" },
                        ]}
                        href="/warehouse"
                    />
                    <KpiCard
                        loading={loading}
                        icon={<Package size={22} />}
                        color="amber"
                        title="Activity วันนี้"
                        label="Demold & Cutting"
                        main={(summary?.activity.demoldJobCount ?? 0) + (summary?.activity.cuttingJobCount ?? 0)}
                        mainUnit="jobs"
                        details={[
                            { label: "Demold", value: summary?.activity.demoldJobCount ?? 0, unit: "jobs" },
                            { label: "Cutting", value: summary?.activity.cuttingJobCount ?? 0, unit: "jobs" },
                        ]}
                        href="/production/demold"
                    />
                </div>
            </div>
            --- */}

            {/* --- 3. Quick Link (เดิมคือ Quick Actions) --- */}
            <div className="mb-8">
                <h3 className="mb-4 ml-1 text-xs font-black uppercase tracking-[0.2em] text-slate-400">
                    Quick Link
                </h3>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                    {quickLinkModules.map((mod, idx) => (
                        <ShortcutCard
                            key={mod.code}
                            icon={<span className="[&_svg]:h-[22px] [&_svg]:w-[22px]">{resolveIcon(mod)}</span>}
                            label={mod.title ?? mod.code}
                            detail={mod.subTitle ?? ""}
                            color={SHORTCUT_COLORS[idx % SHORTCUT_COLORS.length]}
                            href={mod.path ?? "/"}
                        />
                    ))}
                </div>
            </div>

            {/* --- 4. Quick Actions — Active Production & Warehouse --- */}
            {(moldingPerm.canAccess || warehousePerm.canAccess) && (
                <div>
                    <div className="mb-5 flex items-center justify-between">
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">
                            Quick Actions
                        </h3>
                    </div>

                    {(loadingActive || loadingWarehouse) ? (
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-[repeat(auto-fill,minmax(320px,1fr))]">
                            {[1, 2].map((i) => (
                                <div key={i} className="animate-pulse rounded-2xl border border-slate-100 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                                    <div className="mb-4 h-3 w-24 rounded bg-slate-200 dark:bg-gray-700" />
                                    <div className="space-y-3">
                                        <div className="h-3 w-full rounded bg-slate-100 dark:bg-gray-700" />
                                        <div className="h-3 w-3/4 rounded bg-slate-100 dark:bg-gray-700" />
                                        <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-gray-700" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (activeProductions.length === 0 && warehouseInbounds.length === 0) ? (
                        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 py-12 dark:border-gray-700 dark:bg-gray-800/30">
                            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-gray-700 dark:text-gray-500">
                                <Settings size={24} />
                            </div>
                            <p className="text-sm font-bold text-slate-400 dark:text-gray-500">
                                ไม่มีรายการที่กำลังดำเนินการ
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-[repeat(auto-fill,minmax(320px,1fr))]">
                            {moldingPerm.canAccess && activeProductions.map((order) => (
                                <ActiveMoldingCard key={order.id} order={order} />
                            ))}
                            {warehousePerm.canAccess && warehouseInbounds.map((item) => (
                                <ActiveWarehouseCard key={item.id} item={item} />
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

// --- KPI Card ---
interface KpiDetail { label: string; value: number; unit: string; }
interface KpiCardProps {
    loading: boolean;
    icon: React.ReactNode;
    color: "blue" | "indigo" | "emerald" | "amber";
    title: string;
    label: string;
    main: number;
    mainUnit: string;
    details: KpiDetail[];
    href: string;
}

const KpiCard: React.FC<KpiCardProps> = ({ loading, icon, color, title, label, main, mainUnit, details, href }) => {
    const colorMap = {
        blue: { bg: "bg-blue-50 dark:bg-blue-900/20", text: "text-blue-600", bar: "bg-blue-500" },
        indigo: { bg: "bg-indigo-50 dark:bg-indigo-900/20", text: "text-indigo-600", bar: "bg-indigo-500" },
        emerald: { bg: "bg-emerald-50 dark:bg-emerald-900/20", text: "text-emerald-600", bar: "bg-emerald-500" },
        amber: { bg: "bg-amber-50 dark:bg-amber-900/20", text: "text-amber-600", bar: "bg-amber-500" },
    };
    const c = colorMap[color];

    return (
        <Link
            href={href}
            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5 dark:border-gray-800 dark:bg-gray-900"
        >
            <div className={`h-1 w-full ${c.bar}`} />
            <div className="flex flex-1 flex-col p-5">
                <div className="mb-4 flex items-center justify-between">
                    <div className={`rounded-xl p-2 ${c.bg} ${c.text}`}>{icon}</div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{title}</span>
                </div>
                <p className="mb-1 text-[10px] font-bold uppercase text-slate-400">{label}</p>
                {loading ? (
                    <div className="mt-1 h-8 w-20 animate-pulse rounded-lg bg-slate-100 dark:bg-gray-700" />
                ) : (
                    <p className="text-3xl font-black tracking-tight text-slate-800 dark:text-white">
                        {main.toLocaleString()}
                        <span className="ml-1 text-base font-bold text-slate-400">{mainUnit}</span>
                    </p>
                )}
                {details.length > 0 && (
                    <div className="mt-4 space-y-1 border-t border-slate-50 pt-3 dark:border-gray-800">
                        {details.map((d) => (
                            <div key={d.label} className="flex items-center justify-between text-xs">
                                <span className="text-slate-500">{d.label}</span>
                                {loading ? (
                                    <div className="h-3 w-10 animate-pulse rounded bg-slate-100 dark:bg-gray-700" />
                                ) : (
                                    <span className="font-bold text-slate-700 dark:text-gray-300">
                                        {d.value.toLocaleString()} {d.unit}
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
            <div className="flex items-center justify-end px-5 py-2 text-[10px] font-bold text-slate-400 transition group-hover:text-slate-600 dark:group-hover:text-gray-300">
                ดูรายละเอียด <ArrowRight size={12} className="ml-1 transition-transform group-hover:translate-x-1" />
            </div>
        </Link>
    );
};

// --- Shortcut Card ---
interface ShortcutCardProps {
    icon: React.ReactNode;
    label: string;
    detail: string;
    color: "blue" | "indigo" | "orange" | "emerald" | "amber";
    href: string;
}

const ShortcutCard: React.FC<ShortcutCardProps> = ({ icon, label, detail, color, href }) => {
    const colorStyles = {
        blue: "bg-blue-600 shadow-blue-200/50",
        indigo: "bg-indigo-600 shadow-indigo-200/50",
        orange: "bg-orange-500 shadow-orange-200/50",
        emerald: "bg-emerald-600 shadow-emerald-200/50",
        amber: "bg-amber-500 shadow-amber-200/50",
    };

    return (
        <Link
            href={href}
            className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-slate-100 bg-white p-5 text-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-md hover:border-slate-200 active:scale-95 dark:border-gray-800 dark:bg-gray-900"
        >
            <div
                className={`mb-3 flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-xl transition-transform group-hover:scale-110 ${colorStyles[color]}`}
            >
                {icon}
            </div>
            <p className="mb-0.5 text-xs font-black tracking-tight text-slate-800 dark:text-white">{label}</p>
            <p className="text-[9px] font-bold uppercase tracking-tighter text-slate-400">{detail}</p>
        </Link>
    );
};

// --- Quick Link Card ---
interface QuickLinkCardProps {
    icon: React.ReactNode;
    title: string;
    subtitle: string;
    href: string;
}

const QuickLinkCard: React.FC<QuickLinkCardProps> = ({ icon, title, subtitle, href }) => (
    <Link
        href={href}
        className="group flex min-h-[10rem] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition-all hover:border-brand-500 hover:bg-brand-50 active:scale-95 dark:border-gray-700 dark:bg-gray-800/50 dark:hover:border-brand-500 dark:hover:bg-brand-900/20"
    >
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm transition-all group-hover:bg-brand-500 group-hover:text-white dark:bg-gray-800 dark:text-gray-400">
            {icon}
        </div>
        <h3 className="text-xs font-bold uppercase tracking-tight text-slate-500 group-hover:text-brand-600 dark:text-gray-400 dark:group-hover:text-brand-400">
            {title}
        </h3>
        <p className="mt-1 text-[9px] font-semibold uppercase leading-none tracking-widest text-slate-400 dark:text-gray-500">
            {subtitle}
        </p>
    </Link>
);

// --- Active Warehouse Card ---
interface ActiveWarehouseCardProps {
    item: WarehouseDailySummaryItem;
}

const ActiveWarehouseCard: React.FC<ActiveWarehouseCardProps> = ({ item }) => {
    const formatDate = (dateStr: string) => {
        try {
            const date = new Date(dateStr);
            const dd = String(date.getDate()).padStart(2, "0");
            const mm = String(date.getMonth() + 1).padStart(2, "0");
            const yyyy = date.getFullYear();
            return `${dd}/${mm}/${yyyy}`;
        } catch {
            return dateStr;
        }
    };

    return (
        <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5 dark:border-gray-800 dark:bg-gray-900">
            {/* Category Header */}
            <div className="flex items-center gap-2 bg-orange-500 px-5 py-2.5">
                <Warehouse size={14} className="text-white/80" />
                <span className="text-xs font-bold text-white">ส่งสินค้าเข้าคลัง</span>
            </div>

            {/* Date Header */}
            <div className="flex items-center justify-between px-5 pt-3 pb-3">
                <span className="text-sm font-black text-slate-800 dark:text-white">
                    {formatDate(item.date)}
                </span>
                <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-bold text-orange-600 dark:bg-orange-900/30 dark:text-orange-400">
                    วันนี้
                </span>
            </div>

            {/* Body */}
            <div className="space-y-2.5 px-5 pb-4">
                <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">จำนวนสินค้า</span>
                    <span className="font-bold text-slate-700 dark:text-gray-300">{item.productCount} รายการ</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">จำนวน Job</span>
                    <span className="font-bold text-slate-700 dark:text-gray-300">{item.jobCount} งาน</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">จำนวนกล่อง</span>
                    <span className="font-bold text-slate-700 dark:text-gray-300">{item.totalBoxes.toLocaleString()} กล่อง</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">จำนวนชิ้น</span>
                    <span className="font-bold text-slate-700 dark:text-gray-300">{item.totalPcs.toLocaleString()} ชิ้น</span>
                </div>
            </div>

            {/* Footer */}
            <div className="px-5 pb-4 pt-1">
                <Link
                    href={`/warehouse/${item.id}`}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-orange-600 hover:shadow-md active:scale-95"
                >
                    ดูรายละเอียด
                    <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </Link>
            </div>
        </div>
    );
};

// --- Active Molding Card ---
interface ActiveMoldingCardProps {
    order: ActiveProductionOrder;
}

const ActiveMoldingCard: React.FC<ActiveMoldingCardProps> = ({ order }) => {
    const formatDate = (dateStr: string) => {
        try {
            const date = new Date(dateStr);
            const dd = String(date.getDate()).padStart(2, "0");
            const mm = String(date.getMonth() + 1).padStart(2, "0");
            const yyyy = date.getFullYear();
            return `${dd}/${mm}/${yyyy}`;
        } catch {
            return dateStr;
        }
    };

    const formatTime = (timeStr: string) => {
        // Backend sends "HH:mm:ss" or "HH:mm", convert to "HH.mm"
        if (!timeStr) return "-";
        const parts = timeStr.split(":");
        if (parts.length >= 2) {
            return `${parts[0]}.${parts[1]}`;
        }
        return timeStr;
    };

    return (
        <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5 dark:border-gray-800 dark:bg-gray-900">
            {/* Category Header */}
            <div className="flex items-center gap-2 bg-indigo-600 px-5 py-2.5">
                <Layers size={14} className="text-white/80" />
                <span className="text-xs font-bold text-white">ขึ้นรูปสินค้า</span>
            </div>

            {/* Job Header */}
            <div className="flex items-center justify-between px-5 pt-3 pb-3">
                <span className="text-sm font-black text-slate-800 dark:text-white">
                    {order.jobNo}
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                    กำลังผลิต
                </span>
            </div>

            {/* Body */}
            <div className="space-y-2.5 px-5 pb-4">
                <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">รหัสสินค้า</span>
                    <span className="font-bold text-slate-700 dark:text-gray-300">{order.productCode}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">รหัสวัตถุดิบ</span>
                    <span className="font-bold text-slate-700 dark:text-gray-300">{order.materialCode || "-"}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">วันที่ผลิต</span>
                    <span className="font-bold text-slate-700 dark:text-gray-300">{formatDate(order.productionDate)}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">เครื่องจักร</span>
                    <span className="font-bold text-slate-700 dark:text-gray-300">{order.machineCode}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">กะผลิต</span>
                    <span className="font-bold text-slate-700 dark:text-gray-300">{order.shiftName || "-"}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">เวลา</span>
                    <span className="font-bold text-slate-700 dark:text-gray-300">
                        {formatTime(order.startTime)} - {formatTime(order.endTime)}
                    </span>
                </div>
            </div>

            {/* Footer */}
            <div className="px-5 pb-4 pt-1">
                <Link
                    href={`/production/molding/${order.id}`}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md active:scale-95"
                >
                    ดำเนินการต่อ
                    <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </Link>
            </div>
        </div>
    );
};
