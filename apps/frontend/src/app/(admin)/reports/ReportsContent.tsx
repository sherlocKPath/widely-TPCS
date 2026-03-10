"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
    BarChart3,
    Layers,
    Warehouse,
    TrendingUp,
    Download,
    FileText,
    ArrowUpDown,
    AlertCircle
} from "lucide-react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import Pagination from "@/components/ui/pagination/Pagination";
import { reportService } from "@/services/reportService";
import { dt } from "@/styles/dataTable";
import type {
    MoldingVsMaterialReport,
    DemoldVsWarehouseReport,
    ReportFilterParams,
} from "@/types/report";

const PAGE_SIZE = 20;

const EMPTY_SEARCH = {
    jobNo: "",
    productCode: "",
    startDate: "",
    endDate: "",
};

// ────────────── helpers ──────────────

function formatNumber(n: number): string {
    return n.toLocaleString("th-TH");
}

// ────────────── Summary Card ──────────────

interface SummaryCardProps {
    icon: React.ReactNode;
    label: string;
    value: string | number;
    sub?: string;
    accent: string;
}

const SummaryCard: React.FC<SummaryCardProps> = ({
    icon,
    label,
    value,
    sub,
    accent,
}) => (
    <div className="flex items-start gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-white/[0.03]">
        <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-lg ${accent}`}
        >
            {icon}
        </div>
        <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">
                {label}
            </p>
            <p className="mt-0.5 text-2xl font-black tracking-tight text-gray-800 dark:text-white/90">
                {typeof value === "number" ? formatNumber(value) : value}
            </p>
            {sub && (
                <p className="mt-0.5 text-[10px] font-semibold text-gray-400 dark:text-gray-500">
                    {sub}
                </p>
            )}
        </div>
    </div>
);

// ────────────── Main Component ──────────────

type ReportType = "molding-vs-material" | "demold-vs-warehouse";

export default function ReportsContent() {
    const [reportType, setReportType] = useState<ReportType>("molding-vs-material");

    const [moldingReport, setMoldingReport] = useState<MoldingVsMaterialReport | null>(null);
    const [demoldReport, setDemoldReport] = useState<DemoldVsWarehouseReport | null>(null);

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [isSearchExpanded, setIsSearchExpanded] = useState(false);
    const [tempSearch, setTempSearch] = useState(EMPTY_SEARCH);
    const [activeSearch, setActiveSearch] = useState(EMPTY_SEARCH);
    const [currentPage, setCurrentPage] = useState(1);

    // sort state
    const [sortField, setSortField] = useState<string | null>(null);
    const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

    const fetchReport = useCallback(
        async (type: ReportType, filters: typeof EMPTY_SEARCH, page: number) => {
            try {
                setIsLoading(true);
                setError(null);

                const params: ReportFilterParams = { page, pageSize: PAGE_SIZE };
                if (filters.jobNo.trim()) params.jobNo = filters.jobNo.trim();
                if (filters.productCode.trim())
                    params.productCode = filters.productCode.trim();
                if (filters.startDate) params.startDate = filters.startDate;
                if (filters.endDate) params.endDate = filters.endDate;

                if (type === "molding-vs-material") {
                    const res = await reportService.getMoldingVsMaterial(params);
                    if (res.data.success && res.data.data) {
                        setMoldingReport(res.data.data);
                    } else {
                        setMoldingReport(null);
                    }
                    setDemoldReport(null);
                } else {
                    const res = await reportService.getDemoldVsWarehouse(params);
                    if (res.data.success && res.data.data) {
                        setDemoldReport(res.data.data);
                    } else {
                        setDemoldReport(null);
                    }
                    setMoldingReport(null);
                }
            } catch {
                setError("เกิดข้อผิดพลาดในการโหลดข้อมูลรายงาน");
                setMoldingReport(null);
                setDemoldReport(null);
            } finally {
                setIsLoading(false);
            }
        },
        [],
    );

    useEffect(() => {
        fetchReport(reportType, EMPTY_SEARCH, 1);
    }, [fetchReport, reportType]);

    // ── handlers ──

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) => {
        const { name, value } = e.target;
        setTempSearch((prev) => ({ ...prev, [name]: value }));
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setActiveSearch(tempSearch);
        setCurrentPage(1);
        setIsSearchExpanded(false);
        fetchReport(reportType, tempSearch, 1);
    };

    const handleClearSearch = () => {
        setTempSearch(EMPTY_SEARCH);
        setActiveSearch(EMPTY_SEARCH);
        setCurrentPage(1);
        fetchReport(reportType, EMPTY_SEARCH, 1);
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        fetchReport(reportType, activeSearch, page);
    };

    const handleSort = (field: string) => {
        if (sortField === field) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortField(field);
            setSortDir("asc");
        }
    };

    const handleTabChange = (type: ReportType) => {
        if (isLoading) return;
        setReportType(type);
        setSortField(null);
        setSortDir("asc");
        setTempSearch(EMPTY_SEARCH);
        setActiveSearch(EMPTY_SEARCH);
        setCurrentPage(1);
    };

    // ── export helpers ──
    const getExportData = () => {
        let headers: string[] = [];
        let rows: any[] = [];
        let title = "";

        if (reportType === "molding-vs-material" && moldingReport) {
            title = "Report_Material_Vs_Molding";
            headers = [
                "วันที่เบิกม้วน",
                "รหัสสินค้า",
                "Lot No",
                "จำนวนเบิก(ม้วน)",
                "วันที่ผลิต",
                "รหัสสินค้า",
                "Lot No",
                "จำนวนผลิต(ม้วน)",
                "ผลต่าง",
            ];
            rows = moldingReport.items.map((item) => [
                item.materialDate || "-",
                item.materialProductCode || "-",
                item.materialLotNo || "-",
                item.materialAmount > 0 ? item.materialAmount : "-",
                item.moldingDate || "-",
                item.moldingProductCode || "-",
                item.moldingLotNo || "-",
                item.moldingRolls > 0 ? item.moldingRolls : "-",
                item.difference != null ? item.difference : "-",
            ]);
        } else if (reportType === "demold-vs-warehouse" && demoldReport) {
            title = "Report_Warehouse_Vs_Demold";
            headers = [
                "วันที่รับเข้า",
                "รหัสสินค้า",
                "Job No.",
                "จำนวนรับเข้า",
                "วันที่แกะสินค้า",
                "รหัสสินค้า",
                "Job No.",
                "จำนวนแกะสินค้า",
                "ผลต่าง",
            ];
            rows = demoldReport.items.map((item) => [
                item.warehouseDate || "-",
                item.warehouseProductCode || "-",
                item.warehouseJobNo || "-",
                item.warehouseTotalPcs > 0 ? item.warehouseTotalPcs : "-",
                item.demoldDate || "-",
                item.demoldProductCode || "-",
                item.demoldJobNo || "-",
                item.demoldTotalQty > 0 ? item.demoldTotalQty : "-",
                item.difference != null ? item.difference : "-",
            ]);
        }
        return { headers, rows, title };
    };

    const handleExportExcel = () => {
        const { headers, rows, title } = getExportData();
        if (rows.length === 0) return alert("ไม่มีข้อมูลสำหรับ Export");

        const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Report");
        XLSX.writeFile(wb, `${title}.xlsx`);
    };

    const handleExportPDF = () => {
        const { headers, rows, title } = getExportData();
        if (rows.length === 0) return alert("ไม่มีข้อมูลสำหรับ Export");

        const doc = new jsPDF("landscape", "pt", "a4");
        doc.setFontSize(16);
        doc.text(title, 40, 40);

        autoTable(doc, {
            startY: 60,
            head: [headers],
            body: rows,
            styles: { fontSize: 10 },
            headStyles: { fillColor: [52, 114, 247] },
        });

        doc.save(`${title}.pdf`);
    };

    // ── render helpers ──

    // ── sort items client-side ──
    const sortedMoldingItems = React.useMemo(() => {
        if (!moldingReport?.items) return [];
        if (!sortField) return moldingReport.items;
        const copy = [...moldingReport.items];
        copy.sort((a, b) => {
            const valA = (a as any)[sortField];
            const valB = (b as any)[sortField];
            if (typeof valA === "number" && typeof valB === "number") {
                return sortDir === "asc" ? valA - valB : valB - valA;
            }
            const strA = String(valA ?? "");
            const strB = String(valB ?? "");
            return sortDir === "asc" ? strA.localeCompare(strB) : strB.localeCompare(strA);
        });
        return copy;
    }, [moldingReport?.items, sortField, sortDir]);

    const sortedDemoldItems = React.useMemo(() => {
        if (!demoldReport?.items) return [];
        if (!sortField) return demoldReport.items;
        const copy = [...demoldReport.items];
        copy.sort((a, b) => {
            const valA = (a as any)[sortField];
            const valB = (b as any)[sortField];
            if (typeof valA === "number" && typeof valB === "number") {
                return sortDir === "asc" ? valA - valB : valB - valA;
            }
            const strA = String(valA ?? "");
            const strB = String(valB ?? "");
            return sortDir === "asc" ? strA.localeCompare(strB) : strB.localeCompare(strA);
        });
        return copy;
    }, [demoldReport?.items, sortField, sortDir]);

    // ────────────── RENDER ──────────────

    return (
        <div className="space-y-6 p-4 md:p-6">
            {/* ── Header ── */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center space-x-3">
                    <span className="text-slate-500">
                        <BarChart3 className="h-6 w-6" />
                    </span>
                    <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
                        รายงานเปรียบเทียบข้อมูล
                    </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={handleExportExcel}
                        className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                    >
                        <FileText className="h-4 w-4 text-emerald-600" />
                        Export Excel
                    </button>
                    {/* <button
                        onClick={handleExportPDF}
                        className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                    >
                        <Download className="h-4 w-4 text-red-500" />
                        Export PDF
                    </button> */}
                </div>
            </div>

            {/* ── Tabs ── */}
            <div className="flex flex-wrap gap-2 rounded-xl bg-gray-100 p-1 dark:bg-gray-800/60 w-fit">
                <button
                    onClick={() => handleTabChange("molding-vs-material")}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold transition-all ${reportType === "molding-vs-material"
                            ? "bg-white text-brand-600 shadow-sm dark:bg-gray-900 dark:text-brand-400"
                            : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
                        }`}
                >
                    เปรียบเทียบ ขึ้นรูป - เบิกวัตถุดิบ
                </button>
                <button
                    onClick={() => handleTabChange("demold-vs-warehouse")}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold transition-all ${reportType === "demold-vs-warehouse"
                            ? "bg-white text-brand-600 shadow-sm dark:bg-gray-900 dark:text-brand-400"
                            : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
                        }`}
                >
                    เปรียบเทียบ เข้าคลัง - แกะสินค้า
                </button>
            </div>

            {/* ── Summary Cards ── */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {reportType === "molding-vs-material" && moldingReport && (
                    <>
                        <SummaryCard
                            icon={<Layers size={22} />}
                            label="ยอดเบิกวัตถุดิบรวม (ม้วน)"
                            value={moldingReport.summary.totalMaterialAmount}
                            sub="จำนวนเบิกสะสมทั้งหมด"
                            accent="bg-blue-600 shadow-blue-200/50"
                        />
                        <SummaryCard
                            icon={<TrendingUp size={22} />}
                            label="ยอดขึ้นรูปรวม (ม้วน)"
                            value={moldingReport.summary.totalMoldingRolls}
                            sub="จำนวนขึ้นรูปสะสมทั้งหมด"
                            accent="bg-emerald-600 shadow-emerald-200/50"
                        />
                        <SummaryCard
                            icon={<AlertCircle size={22} />}
                            label="ผลต่างรวม"
                            value={moldingReport.summary.totalMaterialAmount - moldingReport.summary.totalMoldingRolls}
                            sub="เบิกวัตถุดิบ - ขึ้นรูป"
                            accent="bg-amber-500 shadow-amber-200/50"
                        />
                    </>
                )}

                {reportType === "demold-vs-warehouse" && demoldReport && (
                    <>
                        <SummaryCard
                            icon={<Warehouse size={22} />}
                            label="ยอดเข้าคลังรวม (ชิ้น)"
                            value={demoldReport.summary.totalWarehousePcs}
                            sub="จำนวนชิ้นรับเข้าสะสม"
                            accent="bg-emerald-600 shadow-emerald-200/50"
                        />
                        <SummaryCard
                            icon={<Layers size={22} />}
                            label="ยอดแกะสินค้ารวม (ชิ้น)"
                            value={demoldReport.summary.totalDemoldQty}
                            sub="จำนวนแกะสินค้าสะสมทั้งหมด"
                            accent="bg-blue-600 shadow-blue-200/50"
                        />
                        <SummaryCard
                            icon={<TrendingUp size={22} />}
                            label="ผลต่างรวม"
                            value={demoldReport.summary.totalWarehousePcs - demoldReport.summary.totalDemoldQty}
                            sub="เข้าคลัง - แกะสินค้า"
                            accent="bg-amber-500 shadow-amber-200/50"
                        />
                    </>
                )}
            </div>

            {/* ── Table Wrapper ── */}
            <div className={dt.wrapper}>
                {/* Search Bar */}
                <div
                    onClick={() => setIsSearchExpanded((v) => !v)}
                    className={dt.searchBar}
                >
                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                        <svg
                            className="text-brand-500 h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                            />
                        </svg>
                        <span className="text-sm font-bold">ค้นหา / กรองข้อมูล</span>
                    </div>
                    <svg
                        className={`h-4 w-4 text-gray-500 transition-transform ${isSearchExpanded ? "rotate-180" : ""}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M19 9l-7 7-7-7"
                        />
                    </svg>
                </div>

                {isSearchExpanded && (
                    <form onSubmit={handleSearchSubmit} className={dt.searchForm}>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                            {/* Job No. */}
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                                    Job No.
                                </label>
                                <input
                                    name="jobNo"
                                    value={tempSearch.jobNo}
                                    onChange={handleInputChange}
                                    type="text"
                                    placeholder="ระบุเลขที่ Job"
                                    className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 transition outline-none focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                                />
                            </div>
                            {/* รหัสสินค้า */}
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                                    รหัสสินค้า
                                </label>
                                <input
                                    name="productCode"
                                    value={tempSearch.productCode}
                                    onChange={handleInputChange}
                                    type="text"
                                    placeholder="ระบุรหัสสินค้า"
                                    className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 transition outline-none focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                                />
                            </div>
                            {/* Date Range */}
                            <div className="space-y-1.5 lg:col-span-2">
                                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                                    วันที่ (จาก – ถึง)
                                </label>
                                <div className="flex items-center gap-2">
                                    <input
                                        name="startDate"
                                        value={tempSearch.startDate}
                                        onChange={handleInputChange}
                                        type="date"
                                        className="focus:border-brand-500 w-full rounded-md border border-gray-300 bg-white px-2 py-2 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                                    />
                                    <span className="text-xs text-gray-400">–</span>
                                    <input
                                        name="endDate"
                                        value={tempSearch.endDate}
                                        onChange={handleInputChange}
                                        type="date"
                                        className="focus:border-brand-500 w-full rounded-md border border-gray-300 bg-white px-2 py-2 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={handleClearSearch}
                                className="flex items-center gap-1.5 rounded-lg bg-gray-100 px-5 py-2 text-sm font-bold text-gray-700 transition hover:bg-gray-200 active:scale-95 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                            >
                                ล้างค่า
                            </button>
                            <button
                                type="submit"
                                className="bg-brand-500 hover:bg-brand-600 flex items-center gap-1.5 rounded-lg px-7 py-2 text-sm font-bold text-white shadow-md transition active:scale-95"
                            >
                                ค้นหา
                            </button>
                        </div>
                    </form>
                )}

                {/* ── Table ── */}
                <div className={dt.scrollArea}>
                    <table className={dt.table}>
                        <thead className={dt.thead}>
                            {reportType === "molding-vs-material" && (
                                <>
                                    <tr>
                                        <th colSpan={4} className="border-b border-r border-gray-200 bg-blue-50 px-4 py-2 text-center text-xs font-bold uppercase tracking-wider text-blue-700 dark:border-gray-700 dark:bg-blue-900/20 dark:text-blue-400">
                                            ข้อมูลการเบิกวัตถุดิบ
                                        </th>
                                        <th colSpan={4} className="border-b border-r border-gray-200 bg-emerald-50 px-4 py-2 text-center text-xs font-bold uppercase tracking-wider text-emerald-700 dark:border-gray-700 dark:bg-emerald-900/20 dark:text-emerald-400">
                                            ข้อมูลการผลิต
                                        </th>
                                        <th colSpan={1} className="border-b border-gray-200 bg-amber-50 px-4 py-2 text-center text-xs font-bold uppercase tracking-wider text-amber-700 dark:border-gray-700 dark:bg-amber-900/20 dark:text-amber-400">
                                            ผลต่าง
                                        </th>
                                    </tr>
                                    <tr>
                                        <SortableTh field="materialDate" label="วันที่เบิกม้วน" current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="materialProductCode" label="รหัสสินค้า" current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="materialLotNo" label="Lot No" current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="materialAmount" label="จน.เบิกออก" current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="moldingDate" label="วันที่ผลิต" current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="moldingProductCode" label="รหัสสินค้า" current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="moldingLotNo" label="Lot No" current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="moldingRolls" label="จำนวนผลิต" current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="difference" label="ผลต่าง" current={sortField} dir={sortDir} onSort={handleSort} center />
                                    </tr>
                                </>
                            )}

                            {reportType === "demold-vs-warehouse" && (
                                <>
                                    <tr>
                                        <th colSpan={4} className="border-b border-r border-gray-200 bg-emerald-50 px-4 py-2 text-center text-xs font-bold uppercase tracking-wider text-emerald-700 dark:border-gray-700 dark:bg-emerald-900/20 dark:text-emerald-400">
                                            ข้อมูลเข้าคลัง (Warehouse)
                                        </th>
                                        <th colSpan={4} className="border-b border-r border-gray-200 bg-blue-50 px-4 py-2 text-center text-xs font-bold uppercase tracking-wider text-blue-700 dark:border-gray-700 dark:bg-blue-900/20 dark:text-blue-400">
                                            ข้อมูลการแกะสินค้า (Demold)
                                        </th>
                                        <th colSpan={1} className="border-b border-gray-200 bg-amber-50 px-4 py-2 text-center text-xs font-bold uppercase tracking-wider text-amber-700 dark:border-gray-700 dark:bg-amber-900/20 dark:text-amber-400">
                                            ผลต่าง
                                        </th>
                                    </tr>
                                    <tr>
                                        <SortableTh field="warehouseDate" label="วันที่รับเข้า" current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="warehouseProductCode" label="รหัสสินค้า" current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="warehouseJobNo" label="Job No." current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="warehouseTotalPcs" label="จำนวนรับเข้า" current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="demoldDate" label="วันที่แกะสินค้า" current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="demoldProductCode" label="รหัสสินค้า" current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="demoldJobNo" label="Job No." current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="demoldTotalQty" label="จำนวนแกะสินค้า" current={sortField} dir={sortDir} onSort={handleSort} center />
                                        <SortableTh field="difference" label="ผลต่าง" current={sortField} dir={sortDir} onSort={handleSort} center />
                                    </tr>
                                </>
                            )}
                        </thead>
                        <tbody className={dt.tbody}>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={9} className={dt.empty}>
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-500" />
                                            <span>กำลังโหลดข้อมูลรายงาน...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan={9} className={dt.empty}>
                                        <span className="text-error-500">{error}</span>
                                    </td>
                                </tr>
                            ) : reportType === "molding-vs-material" && sortedMoldingItems.length > 0 ? (
                                sortedMoldingItems.map((item, idx) => (
                                    <tr key={idx} className={dt.tr}>
                                        {/* ── ฝั่งเบิกวัตถุดิบ ── */}
                                        <td className={dt.tdCenter}>
                                            {item.materialDate || <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={`${dt.tdCenter} font-bold`}>
                                            {item.materialProductCode || <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={dt.tdCenter}>
                                            {item.materialLotNo || <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={dt.tdCenter}>
                                            {item.materialAmount > 0 ? (
                                                <span className="inline-flex min-w-[3rem] items-center justify-center rounded-full border border-blue-100 bg-blue-50 px-3 py-1 font-bold text-blue-700">{formatNumber(item.materialAmount)}</span>
                                            ) : <span className="text-xs text-gray-400">–</span>}
                                        </td>

                                        {/* ── ฝั่งขึ้นรูป ── */}
                                        <td className={dt.tdCenter}>
                                            {item.moldingDate || <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={`${dt.tdCenter} font-bold`}>
                                            {item.moldingProductCode || <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={dt.tdCenter}>
                                            {item.moldingLotNo || <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={dt.tdCenter}>
                                            {item.moldingRolls > 0 ? (
                                                <span className="inline-flex min-w-[3rem] items-center justify-center rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 font-bold text-emerald-700">{formatNumber(item.moldingRolls)}</span>
                                            ) : <span className="text-xs text-gray-400">–</span>}
                                        </td>

                                        {/* ── ผลต่าง ── */}
                                        <td className={dt.tdCenter}>
                                            {item.difference != null ? (
                                                <span className={
                                                    item.difference > 0 ? "font-bold text-success-600 dark:text-success-500" :
                                                        item.difference < 0 ? "font-bold text-error-600 dark:text-error-500" :
                                                            "font-bold text-gray-700 dark:text-gray-300"
                                                }>
                                                    {item.difference > 0 ? "+" : ""}{formatNumber(item.difference)}
                                                </span>
                                            ) : <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                    </tr>
                                ))
                            ) : reportType === "demold-vs-warehouse" && sortedDemoldItems.length > 0 ? (
                                sortedDemoldItems.map((item, idx) => (
                                    <tr key={idx} className={dt.tr}>
                                        {/* ── ฝั่งเข้าคลัง ── */}
                                        <td className={dt.tdCenter}>
                                            {item.warehouseDate || <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={`${dt.tdCenter} font-bold`}>
                                            {item.warehouseProductCode || <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={dt.tdCenter}>
                                            {item.warehouseJobNo || <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={dt.tdCenter}>
                                            {item.warehouseTotalPcs > 0 ? (
                                                <span className="inline-flex min-w-[3rem] items-center justify-center rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 font-bold text-emerald-700">{formatNumber(item.warehouseTotalPcs)}</span>
                                            ) : <span className="text-xs text-gray-400">–</span>}
                                        </td>

                                        {/* ── ฝั่งแกะสินค้า ── */}
                                        <td className={dt.tdCenter}>
                                            {item.demoldDate || <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={`${dt.tdCenter} font-bold`}>
                                            {item.demoldProductCode || <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={dt.tdCenter}>
                                            {item.demoldJobNo || <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={dt.tdCenter}>
                                            {item.demoldTotalQty > 0 ? (
                                                <span className="inline-flex min-w-[3rem] items-center justify-center rounded-full border border-blue-100 bg-blue-50 px-3 py-1 font-bold text-blue-700">{formatNumber(item.demoldTotalQty)}</span>
                                            ) : <span className="text-xs text-gray-400">–</span>}
                                        </td>

                                        {/* ── ผลต่าง ── */}
                                        <td className={dt.tdCenter}>
                                            {item.difference != null ? (
                                                <span className={
                                                    item.difference > 0 ? "font-bold text-success-600 dark:text-success-500" :
                                                        item.difference < 0 ? "font-bold text-error-600 dark:text-error-500" :
                                                            "font-bold text-gray-700 dark:text-gray-300"
                                                }>
                                                    {item.difference > 0 ? "+" : ""}{formatNumber(item.difference)}
                                                </span>
                                            ) : <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={9} className={dt.empty}>ไม่พบข้อมูลที่ค้นหา...</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {reportType === "molding-vs-material" && moldingReport && (
                    <Pagination
                        currentPage={currentPage}
                        totalPages={moldingReport.totalPages}
                        totalCount={moldingReport.totalCount}
                        pageSize={PAGE_SIZE}
                        onPageChange={handlePageChange}
                    />
                )}
                {reportType === "demold-vs-warehouse" && demoldReport && (
                    <Pagination
                        currentPage={currentPage}
                        totalPages={demoldReport.totalPages}
                        totalCount={demoldReport.totalCount}
                        pageSize={PAGE_SIZE}
                        onPageChange={handlePageChange}
                    />
                )}
            </div>
        </div>
    );
}

// ────────────── Sortable Header ──────────────

interface SortableThProps {
    field: string;
    label: string;
    current: string | null;
    dir: "asc" | "desc";
    onSort: (field: string) => void;
    center?: boolean;
}

const SortableTh: React.FC<SortableThProps> = ({ field, label, current, dir, onSort, center }) => (
    <th
        className={`${center ? dt.thCenter : dt.th} cursor-pointer select-none transition-colors hover:text-gray-900 dark:hover:text-white`}
        onClick={() => onSort(field)}
    >
        <div className={`inline-flex items-center gap-1 ${center ? "justify-center" : ""}`}>
            <span>{label}</span>
            <ArrowUpDown
                size={12}
                className={current === field ? (dir === "asc" ? "text-brand-500 rotate-0" : "text-brand-500 rotate-180") : "text-gray-300 dark:text-gray-600"}
            />
        </div>
    </th>
);
