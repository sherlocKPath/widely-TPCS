"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
    BarChart3,
    Package,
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
import Badge from "@/components/ui/badge/Badge";
import { reportService } from "@/services/reportService";
import { dt } from "@/styles/dataTable";
import type {
    MoldingVsMaterialReport,
    MoldingVsMaterialItem,
    DemoldVsWarehouseReport,
    DemoldVsWarehouseItem,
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
            title = "Report_Molding_Vs_Material";
            headers = [
                "Job No.",
                "Product Code",
                "Order Qty",
                "Material Draw (Rolls)",
                "Molding Good (Pcs)",
                "Molding Defect (Pcs)",
                "Job Status",
                "Completeness",
            ];
            rows = moldingReport.items.map((item) => {
                let statusStr = "-";
                if (item.materialItemCount > 0 && item.moldingRecordCount > 0) statusStr = "Complete";
                else if (item.materialItemCount > 0 && item.moldingRecordCount === 0) statusStr = "Waiting Molding";
                else if (item.materialItemCount === 0 && item.moldingRecordCount > 0) statusStr = "Molded";

                return [
                    item.jobNo,
                    item.productCode,
                    item.orderQty,
                    item.materialTotalRolls,
                    item.moldingTotalGood,
                    item.moldingQtyDefect,
                    item.statusName,
                    statusStr,
                ];
            });
        } else if (reportType === "demold-vs-warehouse" && demoldReport) {
            title = "Report_Demold_Vs_Warehouse";
            headers = [
                "Job No.",
                "Product Code",
                "Order Qty",
                "Demold Qty (Pcs)",
                "Warehouse (Boxes)",
                "Warehouse (Pcs)",
                "Job Status",
                "Completeness",
            ];
            rows = demoldReport.items.map((item) => {
                let statusStr = "-";
                if (item.demoldItemCount > 0 && item.warehouseItemCount > 0) statusStr = "Complete";
                else if (item.demoldItemCount > 0 && item.warehouseItemCount === 0) statusStr = "Waiting Warehouse";
                else if (item.demoldItemCount === 0 && item.warehouseItemCount > 0) statusStr = "In Warehouse";

                return [
                    item.jobNo,
                    item.productCode,
                    item.orderQty,
                    item.demoldTotalQty,
                    item.warehouseTotalBoxes,
                    item.warehouseTotalPcs,
                    item.statusName,
                    statusStr,
                ];
            });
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

    const getMoldingStatusBadge = (item: MoldingVsMaterialItem) => {
        if (item.materialItemCount > 0 && item.moldingRecordCount > 0) {
            return (
                <Badge variant="light" color="success" size="sm">ครบถ้วน</Badge>
            );
        }
        if (item.materialItemCount > 0 && item.moldingRecordCount === 0) {
            return (
                <Badge variant="light" color="warning" size="sm">รอขึ้นรูป</Badge>
            );
        }
        if (item.materialItemCount === 0 && item.moldingRecordCount > 0) {
            return (
                <Badge variant="light" color="info" size="sm">ขึ้นรูปแล้ว</Badge>
            );
        }
        return <Badge variant="light" color="light" size="sm">–</Badge>;
    };

    const getDemoldStatusBadge = (item: DemoldVsWarehouseItem) => {
        if (item.demoldItemCount > 0 && item.warehouseItemCount > 0) {
            return (
                <Badge variant="light" color="success" size="sm">ครบถ้วน</Badge>
            );
        }
        if (item.demoldItemCount > 0 && item.warehouseItemCount === 0) {
            return (
                <Badge variant="light" color="warning" size="sm">รอเข้าคลัง</Badge>
            );
        }
        if (item.demoldItemCount === 0 && item.warehouseItemCount > 0) {
            return (
                <Badge variant="light" color="info" size="sm">เข้าคลังแล้ว</Badge>
            );
        }
        return <Badge variant="light" color="light" size="sm">–</Badge>;
    };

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
                    <button
                        onClick={handleExportPDF}
                        className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                    >
                        <Download className="h-4 w-4 text-red-500" />
                        Export PDF
                    </button>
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
                    เปรียบเทียบ แกะสินค้า - ส่งเข้าคลัง
                </button>
            </div>

            {/* ── Summary Cards ── */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {reportType === "molding-vs-material" && moldingReport && (
                    <>
                        <SummaryCard
                            icon={<Package size={22} />}
                            label="Job Orders ทั้งหมด"
                            value={moldingReport.summary.totalJobs}
                            sub={`พบข้อมูลเบิกวัตถุดิบ ${moldingReport.summary.jobsWithMaterial} Job`}
                            accent="bg-indigo-600 shadow-indigo-200/50"
                        />
                        <SummaryCard
                            icon={<Layers size={22} />}
                            label="วัตถุดิบเบิก (ม้วน)"
                            value={moldingReport.summary.totalMaterialRolls}
                            sub={`จาก ${moldingReport.summary.jobsWithMaterial} Jobs`}
                            accent="bg-blue-600 shadow-blue-200/50"
                        />
                        <SummaryCard
                            icon={<TrendingUp size={22} />}
                            label="ขึ้นรูป ดี (ชิ้น)"
                            value={moldingReport.summary.totalMoldingGood}
                            sub={`ยอดรวมชิ้นงานดี`}
                            accent="bg-emerald-600 shadow-emerald-200/50"
                        />
                        <SummaryCard
                            icon={<AlertCircle size={22} />}
                            label="ขึ้นรูป เสีย (ชิ้น)"
                            value={moldingReport.summary.totalMoldingDefect}
                            sub="ยอดรวมของเสีย"
                            accent="bg-red-500 shadow-red-200/50"
                        />
                    </>
                )}

                {reportType === "demold-vs-warehouse" && demoldReport && (
                    <>
                        <SummaryCard
                            icon={<Package size={22} />}
                            label="Job Orders ทั้งหมด"
                            value={demoldReport.summary.totalJobs}
                            sub={`พบข้อมูลเข้าคลัง ${demoldReport.summary.jobsWithWarehouse} Job`}
                            accent="bg-indigo-600 shadow-indigo-200/50"
                        />
                        <SummaryCard
                            icon={<Layers size={22} />}
                            label="แกะสินค้า (ชิ้น)"
                            value={demoldReport.summary.totalDemoldQty}
                            sub={`จาก ${demoldReport.summary.jobsWithDemold} Jobs`}
                            accent="bg-blue-600 shadow-blue-200/50"
                        />
                        <SummaryCard
                            icon={<Warehouse size={22} />}
                            label="เข้าคลัง (กล่อง)"
                            value={demoldReport.summary.totalWarehouseBoxes}
                            sub={`จาก ${demoldReport.summary.jobsWithWarehouse} Jobs`}
                            accent="bg-emerald-600 shadow-emerald-200/50"
                        />
                        <SummaryCard
                            icon={<TrendingUp size={22} />}
                            label="เข้าคลัง (ชิ้น)"
                            value={demoldReport.summary.totalWarehousePcs}
                            sub="ยอดรวมสินค้าเข้าคลัง"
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
                            <tr>
                                <SortableTh field="jobNo" label="Job No." current={sortField} dir={sortDir} onSort={handleSort} />
                                <SortableTh field="productCode" label="รหัสสินค้า" current={sortField} dir={sortDir} onSort={handleSort} center />
                                <SortableTh field="orderQty" label="จำนวนสั่ง" current={sortField} dir={sortDir} onSort={handleSort} center />

                                {reportType === "molding-vs-material" && (
                                    <>
                                        <th className={dt.thCenter}>
                                            <div className="flex flex-col items-center">
                                                <span className="text-blue-600 dark:text-blue-400">เบิกวัตถุดิบ</span>
                                                <span className="text-[9px] font-semibold text-gray-400">(ม้วน)</span>
                                            </div>
                                        </th>
                                        <th className={dt.thCenter}>
                                            <div className="flex flex-col items-center">
                                                <span className="text-emerald-600 dark:text-emerald-400">ขึ้นรูป ดี</span>
                                                <span className="text-[9px] font-semibold text-gray-400">(ชิ้น)</span>
                                            </div>
                                        </th>
                                        <th className={dt.thCenter}>
                                            <div className="flex flex-col items-center">
                                                <span className="text-red-500 dark:text-red-400">ขึ้นรูป เสีย</span>
                                                <span className="text-[9px] font-semibold text-gray-400">(ชิ้น)</span>
                                            </div>
                                        </th>
                                    </>
                                )}

                                {reportType === "demold-vs-warehouse" && (
                                    <>
                                        <th className={dt.thCenter}>
                                            <div className="flex flex-col items-center">
                                                <span className="text-blue-600 dark:text-blue-400">แกะสินค้า</span>
                                                <span className="text-[9px] font-semibold text-gray-400">(ชิ้น)</span>
                                            </div>
                                        </th>
                                        <th className={dt.thCenter}>
                                            <div className="flex flex-col items-center">
                                                <span className="text-emerald-600 dark:text-emerald-400">เข้าคลัง</span>
                                                <span className="text-[9px] font-semibold text-gray-400">(กล่อง)</span>
                                            </div>
                                        </th>
                                        <th className={dt.thCenter}>
                                            <div className="flex flex-col items-center">
                                                <span className="text-amber-600 dark:text-amber-400">เข้าคลัง</span>
                                                <span className="text-[9px] font-semibold text-gray-400">(ชิ้น)</span>
                                            </div>
                                        </th>
                                    </>
                                )}

                                <th className={dt.thCenter}>สถานะ Job</th>
                                <th className={dt.thCenter}>ความสมบูรณ์</th>
                            </tr>
                        </thead>
                        <tbody className={dt.tbody}>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={8} className={dt.empty}>
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-500" />
                                            <span>กำลังโหลดข้อมูลรายงาน...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan={8} className={dt.empty}>
                                        <span className="text-error-500">{error}</span>
                                    </td>
                                </tr>
                            ) : reportType === "molding-vs-material" && sortedMoldingItems.length > 0 ? (
                                sortedMoldingItems.map((item) => (
                                    <tr key={item.jobOrderId} className={dt.tr}>
                                        <td className={dt.td}>
                                            <span className="text-brand-600 dark:text-brand-400 font-bold">{item.jobNo}</span>
                                        </td>
                                        <td className={`${dt.tdCenter} font-bold`}>{item.productCode}</td>
                                        <td className={dt.tdCenter}>
                                            <span className="font-semibold text-gray-600 dark:text-gray-300">{formatNumber(item.orderQty)}</span>
                                        </td>

                                        <td className={dt.tdCenter}>
                                            {item.materialTotalRolls > 0 ? (
                                                <span className="inline-flex min-w-[3rem] items-center justify-center rounded-full border border-blue-100 bg-blue-50 px-3 py-1 font-bold text-blue-700">{formatNumber(item.materialTotalRolls)}</span>
                                            ) : <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={dt.tdCenter}>
                                            {item.moldingTotalGood > 0 ? (
                                                <span className="inline-flex min-w-[3rem] items-center justify-center rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 font-bold text-emerald-700">{formatNumber(item.moldingTotalGood)}</span>
                                            ) : <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={dt.tdCenter}>
                                            {item.moldingQtyDefect > 0 ? (
                                                <span className="inline-flex min-w-[3rem] items-center justify-center rounded-full border border-red-100 bg-red-50 px-3 py-1 font-bold text-red-700">{formatNumber(item.moldingQtyDefect)}</span>
                                            ) : <span className="text-xs text-gray-400">–</span>}
                                        </td>

                                        <td className={dt.tdCenter}>
                                            <Badge variant="light" color="info" size="sm">{item.statusName}</Badge>
                                        </td>
                                        <td className={dt.tdCenter}>{getMoldingStatusBadge(item)}</td>
                                    </tr>
                                ))
                            ) : reportType === "demold-vs-warehouse" && sortedDemoldItems.length > 0 ? (
                                sortedDemoldItems.map((item) => (
                                    <tr key={item.jobOrderId} className={dt.tr}>
                                        <td className={dt.td}>
                                            <span className="text-brand-600 dark:text-brand-400 font-bold">{item.jobNo}</span>
                                        </td>
                                        <td className={`${dt.tdCenter} font-bold`}>{item.productCode}</td>
                                        <td className={dt.tdCenter}>
                                            <span className="font-semibold text-gray-600 dark:text-gray-300">{formatNumber(item.orderQty)}</span>
                                        </td>

                                        <td className={dt.tdCenter}>
                                            {item.demoldTotalQty > 0 ? (
                                                <span className="inline-flex min-w-[3rem] items-center justify-center rounded-full border border-blue-100 bg-blue-50 px-3 py-1 font-bold text-blue-700">{formatNumber(item.demoldTotalQty)}</span>
                                            ) : <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={dt.tdCenter}>
                                            {item.warehouseTotalBoxes > 0 ? (
                                                <span className="inline-flex min-w-[3rem] items-center justify-center rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 font-bold text-emerald-700">{formatNumber(item.warehouseTotalBoxes)}</span>
                                            ) : <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={dt.tdCenter}>
                                            {item.warehouseTotalPcs > 0 ? (
                                                <span className="inline-flex min-w-[3rem] items-center justify-center rounded-full border border-amber-100 bg-amber-50 px-3 py-1 font-bold text-amber-700">{formatNumber(item.warehouseTotalPcs)}</span>
                                            ) : <span className="text-xs text-gray-400">–</span>}
                                        </td>

                                        <td className={dt.tdCenter}>
                                            <Badge variant="light" color="info" size="sm">{item.statusName}</Badge>
                                        </td>
                                        <td className={dt.tdCenter}>{getDemoldStatusBadge(item)}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={8} className={dt.empty}>ไม่พบข้อมูลที่ค้นหา...</td>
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
