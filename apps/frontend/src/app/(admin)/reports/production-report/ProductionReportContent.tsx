"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
    BarChart3,
    Package,
    Layers,
    TrendingUp,
    Download,
    FileText,
    ArrowUpDown,
    RotateCcw,
    Search,
    ChevronDown,
    ChevronUp,
    AlertCircle
} from "lucide-react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import Pagination from "@/components/ui/pagination/Pagination";
import Badge from "@/components/ui/badge/Badge";
import FlatpickrDateInput from "@/components/ui/datepicker/FlatpickrDateInput";
import { btn } from "@/styles/button";
import { reportService } from "@/services/reportService";
import { dt } from "@/styles/dataTable";
import type {
    MoldingVsMaterialReport,
    MoldingVsMaterialItem,
    ReportFilterParams,
} from "@/types/report";

const PAGE_SIZE = 20;

const EMPTY_SEARCH = {
    jobNo: "",
    productCode: "",
    startDate: "",
    endDate: "",
};

function formatNumber(n: number): string {
    return n.toLocaleString("th-TH");
}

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
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-lg ${accent}`}>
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

export default function ProductionReportContent() {
    const [report, setReport] = useState<MoldingVsMaterialReport | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [isSearchExpanded, setIsSearchExpanded] = useState(false);
    const [tempSearch, setTempSearch] = useState(EMPTY_SEARCH);
    const [activeSearch, setActiveSearch] = useState(EMPTY_SEARCH);
    const [currentPage, setCurrentPage] = useState(1);

    const [sortField, setSortField] = useState<string | null>(null);
    const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

    const fetchReport = useCallback(
        async (filters: typeof EMPTY_SEARCH, page: number) => {
            try {
                setIsLoading(true);
                setError(null);

                const params: ReportFilterParams = { page, pageSize: PAGE_SIZE };
                if (filters.jobNo.trim()) params.jobNo = filters.jobNo.trim();
                if (filters.productCode.trim())
                    params.productCode = filters.productCode.trim();
                if (filters.startDate) params.startDate = filters.startDate;
                if (filters.endDate) params.endDate = filters.endDate;

                const res = await reportService.getMoldingVsMaterial(params);
                if (res.data.success && res.data.data) {
                    setReport(res.data.data);
                } else {
                    setReport(null);
                }
            } catch {
                setError("เกิดข้อผิดพลาดในการโหลดข้อมูลรายงาน");
                setReport(null);
            } finally {
                setIsLoading(false);
            }
        },
        [],
    );

    useEffect(() => {
        fetchReport(EMPTY_SEARCH, 1);
    }, [fetchReport]);

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) => {
        const { name, value } = e.target;
        setTempSearch((prev) => ({ ...prev, [name]: value }));
    };

    const handleDateChange = (name: string, value: string) => {
        setTempSearch((prev) => ({ ...prev, [name]: value }));
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setActiveSearch(tempSearch);
        setCurrentPage(1);
        setIsSearchExpanded(false);
        fetchReport(tempSearch, 1);
    };

    const handleClearSearch = () => {
        setTempSearch(EMPTY_SEARCH);
        setActiveSearch(EMPTY_SEARCH);
        setCurrentPage(1);
        fetchReport(EMPTY_SEARCH, 1);
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        fetchReport(activeSearch, page);
    };

    const handleSort = (field: string) => {
        if (sortField === field) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortField(field);
            setSortDir("asc");
        }
    };

    const getExportData = () => {
        if (!report) return { headers: [], rows: [], title: "" };

        const title = "Report_Molding_Vs_Material";
        const headers = [
            "วันที่เบิกม้วน",
            "รหัสสินค้า",
            "lot no",
            "จำนวนเบิก",
            "วันที่ผลิต",
            "รหัสสินค้า",
            "lot no",
            "จำนวนผลิต",
            "ผลต่าง",
        ];
        const rows = report.items.map((item) => {
            return [
                item.materialDate || "null",
                item.productCode || "null",
                item.lotNo || "null",
                item.materialTotalAmount > 0 ? item.materialTotalAmount : "null",
                item.moldingDate || "null",
                item.productCode || "null",
                item.lotNo || "null",
                item.moldingTotalGood > 0 ? item.moldingTotalGood : "null",
                item.difference
            ];
        });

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
        doc.text("Production Vs Material Report", 40, 40);

        autoTable(doc, {
            startY: 60,
            head: [headers],
            body: rows,
            styles: { fontSize: 8 },
            headStyles: { fillColor: [52, 114, 247] },
        });

        doc.save(`${title}.pdf`);
    };

    const sortedItems = React.useMemo(() => {
        if (!report?.items) return [];
        if (!sortField) return report.items;
        const copy = [...report.items];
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
    }, [report?.items, sortField, sortDir]);

    return (
        <div className="space-y-6 p-4 md:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center space-x-3">
                    <span className="text-slate-500">
                        <BarChart3 className="h-6 w-6" />
                    </span>
                    <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
                        เปรียบเทียบข้อมูล เบิกวัตถุดิบ - ขึ้นรูปสินค้า
                    </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={handleExportExcel}
                        className={`${btn.base} ${btn.secondary} ${btn.md}`}
                    >
                        <FileText className="h-4 w-4 text-emerald-600" />
                        Export Excel
                    </button>
                    <button
                        onClick={handleExportPDF}
                        className={`${btn.base} ${btn.secondary} ${btn.md}`}
                    >
                        <Download className="h-4 w-4 text-red-500" />
                        Export PDF
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {report && (
                    <>
                        <SummaryCard
                            icon={<Layers size={22} />}
                            label="ยอดเบิกวัตถุดิบรวม (ม้วน)"
                            value={report.summary.totalMaterialAmount}
                            sub={`จำนวนเบิกสะสมทั้งหมด`}
                            accent="bg-blue-600 shadow-blue-200/50"
                        />
                        <SummaryCard
                            icon={<TrendingUp size={22} />}
                            label="ยอดผลิตรวม (ชิ้น)"
                            value={report.summary.totalMoldingGood}
                            sub={`จำนวนขึ้นรูปสะสมทั้งหมด`}
                            accent="bg-emerald-600 shadow-emerald-200/50"
                        />
                        <SummaryCard
                            icon={<AlertCircle size={22} />}
                            label="ผลต่างรวม"
                            value={report.summary.totalMoldingGood - report.summary.totalMaterialAmount}
                            sub={`ขึ้นรูปสินค้า - เบิกวัตถุดิบ`}
                            accent="bg-amber-500 shadow-amber-200/50"
                        />
                    </>
                )}
            </div>

            <div className={dt.wrapper}>
                <div onClick={() => setIsSearchExpanded((v) => !v)} className={dt.searchBar}>
                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                        <svg className="h-4 w-4 text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <span className="text-sm font-bold">ค้นหา</span>
                    </div>
                    {isSearchExpanded ? (
                        <ChevronUp className="h-4 w-4 text-gray-500" />
                    ) : (
                        <ChevronDown className="h-4 w-4 text-gray-500" />
                    )}
                </div>

                {isSearchExpanded && (
                    <form onSubmit={handleSearchSubmit} className={dt.searchForm}>
                        <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr]">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">Job No. / Lot No.</label>
                                <input
                                    name="jobNo"
                                    value={tempSearch.jobNo}
                                    onChange={handleInputChange}
                                    type="text"
                                    placeholder="ระบุเลขที่ Lot/Job"
                                    className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">รหัสสินค้า</label>
                                <input
                                    name="productCode"
                                    value={tempSearch.productCode}
                                    onChange={handleInputChange}
                                    type="text"
                                    placeholder="ระบุรหัสสินค้า"
                                    className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                                />
                            </div>
                            <div className="space-y-2 sm:col-span-2 lg:col-span-2">
                                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">วันที่ (จาก – ถึง)</label>
                                <div className="flex items-center gap-2">
                                    <FlatpickrDateInput
                                        name="startDate"
                                        value={tempSearch.startDate}
                                        onChange={handleDateChange}
                                        maxDate={tempSearch.endDate || undefined}
                                    />
                                    <span className="shrink-0 text-xs text-gray-400">-</span>
                                    <FlatpickrDateInput
                                        name="endDate"
                                        value={tempSearch.endDate}
                                        onChange={handleDateChange}
                                        minDate={tempSearch.startDate || undefined}
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="mt-6 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={handleClearSearch}
                                className={`${btn.base} ${btn.secondary} ${btn.md}`}
                            >
                                <RotateCcw className="h-4 w-4" />
                                ล้างค่า
                            </button>
                            <button
                                type="submit"
                                className={`${btn.base} ${btn.primary} ${btn.md}`}
                            >
                                <Search className="h-4 w-4" />
                                ค้นหา
                            </button>
                        </div>
                    </form>
                )}

                <div className={dt.scrollArea}>
                    <table className={dt.table}>
                        <thead className={dt.thead}>
                            <tr>
                                <SortableTh field="materialDate" label="วันที่เบิกม้วน" current={sortField} dir={sortDir} onSort={handleSort} center />
                                <SortableTh field="productCode" label="รหัสสินค้า" current={sortField} dir={sortDir} onSort={handleSort} center />
                                <SortableTh field="lotNo" label="lot no" current={sortField} dir={sortDir} onSort={handleSort} center />
                                <SortableTh field="materialTotalAmount" label="จำนวนเบิก" current={sortField} dir={sortDir} onSort={handleSort} center />
                                <SortableTh field="moldingDate" label="วันที่ผลิต" current={sortField} dir={sortDir} onSort={handleSort} center />
                                <SortableTh field="productCode" label="รหัสสินค้า" current={sortField} dir={sortDir} onSort={handleSort} center />
                                <SortableTh field="lotNo" label="lot no" current={sortField} dir={sortDir} onSort={handleSort} center />
                                <SortableTh field="moldingTotalGood" label="จำนวนผลิต" current={sortField} dir={sortDir} onSort={handleSort} center />
                                <SortableTh field="difference" label="ผลต่าง" current={sortField} dir={sortDir} onSort={handleSort} center />
                            </tr>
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
                            ) : sortedItems.length > 0 ? (
                                sortedItems.map((item, idx) => (
                                    <tr key={idx} className={dt.tr}>
                                        <td className={dt.tdCenter}>{item.materialDate || "null"}</td>
                                        <td className={dt.tdCenter}>{item.productCode || "null"}</td>
                                        <td className={dt.tdCenter}>{item.lotNo || "null"}</td>
                                        <td className={dt.tdCenter}>
                                            {item.materialTotalAmount > 0 ? formatNumber(item.materialTotalAmount) : "null"}
                                        </td>
                                        <td className={dt.tdCenter}>{item.moldingDate || "null"}</td>
                                        <td className={dt.tdCenter}>{item.productCode || "null"}</td>
                                        <td className={dt.tdCenter}>{item.lotNo || "null"}</td>
                                        <td className={dt.tdCenter}>
                                            {item.moldingTotalGood > 0 ? formatNumber(item.moldingTotalGood) : "null"}
                                        </td>
                                        <td className={dt.tdCenter}>
                                            <span className={
                                                item.difference > 0 ? "text-success-600 dark:text-success-500 font-bold" :
                                                    item.difference < 0 ? "text-error-600 dark:text-error-500 font-bold" :
                                                        "font-bold text-gray-700 dark:text-gray-300"
                                            }>
                                                {item.difference > 0 ? "+" : ""}{formatNumber(item.difference)}
                                            </span>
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

                {report && (
                    <Pagination
                        currentPage={currentPage}
                        totalPages={report.totalPages}
                        totalCount={report.totalCount}
                        pageSize={PAGE_SIZE}
                        onPageChange={handlePageChange}
                    />
                )}
            </div>
        </div>
    );
}

interface SortableThProps {
    field: string;
    label: string;
    current: string | null;
    dir: "asc" | "desc";
    onSort: (field: string) => void;
    center?: boolean;
}

const SortableTh: React.FC<SortableThProps> = ({ field, label, current, dir, onSort, center }) => (
    <th className={`${center ? dt.thCenter : dt.th} cursor-pointer select-none transition-colors hover:text-gray-900 dark:hover:text-white`} onClick={() => onSort(field)}>
        <div className={`inline-flex items-center gap-1 ${center ? "justify-center" : ""}`}>
            <span>{label}</span>
            <ArrowUpDown size={12} className={current === field ? (dir === "asc" ? "text-brand-500 rotate-0" : "text-brand-500 rotate-180") : "text-gray-300 dark:text-gray-600"} />
        </div>
    </th>
);
