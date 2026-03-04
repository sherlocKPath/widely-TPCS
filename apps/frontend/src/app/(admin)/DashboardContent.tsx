"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
    Plus,
    Layers,
    Settings,
    Scissors,
    CheckSquare,
    Warehouse,
    Clock,
    Activity,
    Package,
    ArrowRight,
    BarChart3,
    Boxes,
    RefreshCw,
} from "lucide-react";
import { dashboardService } from "@/services/dashboardService";
import type { DashboardSummary } from "@/types/dashboard";

export default function DashboardContent() {
    const [summary, setSummary] = useState<DashboardSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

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

    useEffect(() => {
        fetchSummary();
    }, []);

    const lastUpdatedTime = new Intl.DateTimeFormat("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
    }).format(lastUpdated);

    return (
        <div className="space-y-8 p-4 md:p-6 xl:p-8 animate-in fade-in duration-700">
            {/* --- 1. Header --- */}
            <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
                <div>
                    <h1 className="text-3xl font-black uppercase tracking-tight text-slate-800 dark:text-white">
                        Production Dashboard
                    </h1>
                    <p className="mt-1 font-bold text-slate-500 dark:text-gray-400">
                        ภาพรวมสถานะการทำงานประจำวัน :{" "}
                        <span className="text-blue-600">{currentDate}</span>
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={fetchSummary}
                        disabled={loading}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                    >
                        <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                        รีเฟรช
                    </button>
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

            {/* --- 2. KPI Summary Cards --- */}
            <div>
                <h3 className="mb-4 ml-1 text-xs font-black uppercase tracking-[0.2em] text-slate-400">
                    Today&apos;s Summary
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {/* Job Orders */}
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

                    {/* Molding */}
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

                    {/* Warehouse Inbound */}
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

                    {/* Demold & Cutting */}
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

            {/* --- 3. Production Quick Actions --- */}
            <div className="mb-8">
                <h3 className="mb-4 ml-1 text-xs font-black uppercase tracking-[0.2em] text-slate-400">
                    System Quick Actions
                </h3>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                    <ShortcutCard
                        icon={<Layers size={22} />}
                        label="เบิกวัตถุดิบ"
                        detail="Issue Material"
                        color="blue"
                        href="/production/materials"
                    />
                    <ShortcutCard
                        icon={<Settings size={22} />}
                        label="บันทึกการขึ้นรูป"
                        detail="Molding Entry"
                        color="indigo"
                        href="/production/molding"
                    />
                    <ShortcutCard
                        icon={<Scissors size={22} />}
                        label="บันทึกการตัด"
                        detail="Cutting Record"
                        color="orange"
                        href="/production/cutting"
                    />
                    <ShortcutCard
                        icon={<CheckSquare size={22} />}
                        label="บันทึกการแกะสินค้า"
                        detail="Demold Record"
                        color="emerald"
                        href="/production/demold"
                    />
                    <ShortcutCard
                        icon={<Warehouse size={22} />}
                        label="ส่งสินค้าเข้าคลัง"
                        detail="Warehouse Inbound"
                        color="amber"
                        href="/warehouse"
                    />
                </div>
            </div>

            {/* --- 4. Quick Add Molding --- */}
            <div>
                <div className="mb-5 flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">
                        Quick Links
                    </h3>
                </div>
                <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    <QuickLinkCard
                        icon={<Plus size={28} />}
                        title="เพิ่มข้อมูลขึ้นรูปใหม่"
                        subtitle="New Production Entry"
                        href="/production/molding"
                    />
                    <QuickLinkCard
                        icon={<Warehouse size={28} />}
                        title="เบิกสินค้าออกจากคลัง"
                        subtitle="Warehouse Outbound"
                        href="/warehouse/outbound"
                    />
                </div>
            </div>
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
