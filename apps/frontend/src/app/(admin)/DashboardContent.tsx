"use client";

import React from "react";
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
    ArrowRight,
} from "lucide-react";

export default function DashboardContent() {
    // Mock current date format like in prototype
    const currentDate = new Intl.DateTimeFormat("th-TH", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(new Date());

    const currentTime = new Intl.DateTimeFormat("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date());

    return (
        <div className="space-y-8 p-4 md:p-6 xl:p-8 animate-in fade-in duration-700">
            {/* --- 1. Header --- */}
            <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
                <div>
                    <h1 className="text-3xl font-black uppercase tracking-tight text-slate-800">
                        Production Dashboard
                    </h1>
                    <p className="mt-1 font-bold text-slate-500">
                        ภาพรวมสถานะการทำงานประจำวัน :{" "}
                        <span className="text-blue-600">{currentDate}</span>
                    </p>
                </div>
                <div className="flex items-center space-x-3 rounded-2xl border border-slate-100 bg-white p-2 shadow-sm">
                    <div className="rounded-xl bg-blue-50 p-2 text-blue-600">
                        <Clock size={20} />
                    </div>
                    <div className="pr-4">
                        <p className="text-[10px] font-black uppercase leading-none text-slate-400">
                            อัปเดตล่าสุด
                        </p>
                        <p className="text-sm font-black text-slate-700">{currentTime} น.</p>
                    </div>
                </div>
            </div>

            {/* --- 2. Production Quick Actions --- */}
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

            {/* --- 3. Production Details & Quick Record Section --- */}
            <div>
                <div className="mb-5 flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">
                        Production Molding Live
                    </h3>
                </div>

                <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {/* Card 1: J104 */}
                    <ProductionLiveCard
                        jobNo="104/0868"
                        productCode="PP-PL17 FB"
                        materialId="5B660055FB"
                        mfgDate="22/01/2569"
                        startTime="07:00"
                        endTime="19:00"
                        shift="A"
                        machine="MC-VF-1"
                        href="/production/molding"
                    />

                    {/* Card 2: J105 */}
                    <ProductionLiveCard
                        jobNo="105/0868"
                        productCode="PP-PL18 BK"
                        materialId="5B660056BK"
                        mfgDate="22/01/2569"
                        startTime="19:00"
                        endTime="04:00"
                        shift="B"
                        machine="MC-VF-2"
                        href="/production/molding"
                    />

                    {/* Card 3: J107 */}
                    <ProductionLiveCard
                        jobNo="107/0868"
                        productCode="PT-PL17 FB"
                        materialId="1L660040AN"
                        mfgDate="22/01/2569"
                        startTime="07:00"
                        endTime="20:00"
                        shift="A"
                        machine="MC-VF-3"
                        href="/production/molding"
                    />

                    {/* Card 4: Quick Action */}
                    <div className="flex h-full flex-col">
                        <Link
                            href="/production/molding"
                            className="group flex min-h-[12rem] flex-1 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition-all hover:border-brand-500 hover:bg-brand-50 active:scale-95 dark:border-gray-700 dark:bg-gray-800/50 dark:hover:border-brand-500 dark:hover:bg-brand-900/20"
                        >
                            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm transition-all group-hover:bg-brand-500 group-hover:text-white dark:bg-gray-800 dark:text-gray-400">
                                <Plus size={28} />
                            </div>
                            <h3 className="text-xs font-bold uppercase tracking-tight text-slate-500 group-hover:text-brand-600 dark:text-gray-400 dark:group-hover:text-brand-400">
                                เพิ่มข้อมูลขึ้นรูปใหม่
                            </h3>
                            <p className="mt-1 text-[9px] font-semibold uppercase leading-none tracking-widest text-slate-400 dark:text-gray-500">
                                New Production Entry
                            </p>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

// --- Sub-components ---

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
            <p className="mb-0.5 text-xs font-black tracking-tight text-slate-800">{label}</p>
            <p className="text-[9px] font-bold uppercase tracking-tighter text-slate-400">{detail}</p>
        </Link>
    );
};

interface ProductionLiveCardProps {
    jobNo: string;
    productCode: string;
    materialId: string;
    mfgDate: string;
    startTime: string;
    endTime: string;
    shift: string;
    machine: string;
    href: string;
}

const ProductionLiveCard: React.FC<ProductionLiveCardProps> = ({
    jobNo,
    productCode,
    materialId,
    mfgDate,
    startTime,
    endTime,
    shift,
    machine,
    href,
}) => (
    <div className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
        <div className="flex-1 p-6">
            <div className="mb-5 flex items-center justify-between">
                <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
                    <Activity size={18} />
                </div>
                <span className="animate-pulse rounded-full border border-emerald-200 bg-emerald-100 px-3 py-1 text-[9px] font-black uppercase tracking-tighter text-emerald-700">
                    กำลังผลิต
                </span>
            </div>

            <div className="space-y-4">
                <div>
                    <p className="mb-1 text-[9px] font-black uppercase leading-none tracking-widest text-slate-400">
                        Job Number
                    </p>
                    <h2 className="text-xl font-black tracking-tight text-slate-800">{jobNo}</h2>
                </div>

                <div className="space-y-2 border-y border-slate-50 py-4">
                    <DetailLine label="รหัสสินค้า" value={productCode} />
                    <DetailLine label="รหัสวัตถุดิบ" value={materialId} />
                    <DetailLine label="วันที่ผลิต" value={mfgDate} />
                    <DetailLine label="เครื่องจักร" value={machine} highlight />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col text-[10px]">
                        <span className="font-bold uppercase tracking-tighter text-slate-400">กะผลิต</span>
                        <span className="font-black uppercase text-indigo-600">{shift}</span>
                    </div>
                    <div className="flex flex-col text-right text-[10px]">
                        <span className="font-bold uppercase tracking-tighter text-slate-400">เวลาปรับแต่ง</span>
                        <span className="font-black text-slate-700">
                            {startTime} - {endTime} น.
                        </span>
                    </div>
                </div>
            </div>
        </div>
        <Link
            href={href}
            className="flex w-full items-center justify-center space-x-2 bg-blue-200 py-4 text-[11px] font-bold uppercase text-brand-600 transition-colors group-hover:bg-brand-50 group-hover:text-brand-700 border-t border-slate-100 dark:bg-gray-800 dark:text-brand-400 dark:border-gray-700 dark:group-hover:bg-gray-800/80"
        >
            <span>ดำเนินการต่อ</span>
            <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
        </Link>
    </div>
);

const DetailLine = ({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) => (
    <div className="flex items-center justify-between text-xs py-1">
        <span className="font-semibold text-slate-500 dark:text-gray-400">{label} :</span>
        <span
            className={`font-bold ${highlight ? "rounded-md bg-indigo-50 px-2 py-0.5 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400" : "text-slate-800 dark:text-gray-200"}`}
        >
            {value}
        </span>
    </div>
);
