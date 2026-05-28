"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
    BarChart3,
    Download,
    FileText,
    ArrowUpDown,
    RotateCcw,
    Search,
    ChevronDown,
    ChevronUp,
    CalendarDays,
} from "lucide-react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import Pagination from "@/components/ui/pagination/Pagination";
import QuickDatePickerModal from "@/components/ui/datepicker/QuickDatePickerModal";
import Checkbox from "@/components/form/input/Checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { btn } from "@/styles/button";
import { reportService } from "@/services/reportService";
import { dt } from "@/styles/dataTable";
import type {
    MoldingVsMaterialReport,
    MoldingVsMaterialItem,
    ReportFilterParams,
} from "@/types/report";

const PAGE_SIZE = 20;

/** yyyy-MM-dd format */
function toISODate(d: Date): string {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}

/** yyyy-MM-dd → dd/MM/yyyy for display */
function toDisplayDate(dateStr: string): string {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-");
    return `${d}/${m}/${y}`;
}

function getDefaultDates() {
    const today = new Date();
    const from = new Date(today);
    from.setFullYear(from.getFullYear() - 1);
    return { startDate: toISODate(from), endDate: toISODate(today) };
}

const DEFAULT_DATES = getDefaultDates();

const DEFAULT_SEARCH = {
    jobNo: "",
    productCode: "",
    startDate: DEFAULT_DATES.startDate,
    endDate: DEFAULT_DATES.endDate,
    excludeZeroDiff: true,
};

function formatNumber(n: number): string {
    return n.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function ProductionReportContent() {
    const [report, setReport] = useState<MoldingVsMaterialReport | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [isSearchExpanded, setIsSearchExpanded] = useState(false);
    const [tempSearch, setTempSearch] = useState(DEFAULT_SEARCH);
    const [activeSearch, setActiveSearch] = useState(DEFAULT_SEARCH);
    const [currentPage, setCurrentPage] = useState(1);

    const [sortField, setSortField] = useState<string | null>(null);
    const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

    const buildParams = useCallback(
        (filters: typeof DEFAULT_SEARCH, page: number, sf: string | null, sd: "asc" | "desc", pageSize: number = PAGE_SIZE): ReportFilterParams => {
            const params: ReportFilterParams = { page, pageSize };
            if (filters.jobNo.trim()) params.jobNo = filters.jobNo.trim();
            if (filters.productCode.trim())
                params.productCode = filters.productCode.trim();
            if (filters.startDate) params.startDate = filters.startDate;
            if (filters.endDate) params.endDate = filters.endDate;
            if (filters.excludeZeroDiff) params.excludeZeroDiff = true;
            if (sf) {
                params.sortField = sf;
                // Invert sort direction for 'difference' because we negated the value in the UI
                params.sortDirection = sf === "difference" ? (sd === "asc" ? "desc" : "asc") : sd;
            }
            return params;
        },
        [],
    );

    const fetchReport = useCallback(
        async (filters: typeof DEFAULT_SEARCH, page: number, sf: string | null = null, sd: "asc" | "desc" = "asc") => {
            try {
                setIsLoading(true);
                setError(null);

                const params = buildParams(filters, page, sf, sd);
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
        [buildParams],
    );

    useEffect(() => {
        fetchReport(DEFAULT_SEARCH, 1);
    }, [fetchReport]);

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) => {
        const { name, value } = e.target;
        setTempSearch((prev) => ({ ...prev, [name]: value }));
    };

    const handleDateChange = (name: string, dateStr: string) => {
        setTempSearch((prev) => ({ ...prev, [name]: dateStr }));
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setActiveSearch(tempSearch);
        setCurrentPage(1);
        setIsSearchExpanded(false);
        fetchReport(tempSearch, 1, sortField, sortDir);
    };

    const handleClearSearch = () => {
        setTempSearch(DEFAULT_SEARCH);
        setActiveSearch(DEFAULT_SEARCH);
        setCurrentPage(1);
        setSortField(null);
        setSortDir("asc");
        fetchReport(DEFAULT_SEARCH, 1);
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        fetchReport(activeSearch, page, sortField, sortDir);
    };

    const handleSort = (field: string) => {
        let newField = field;
        let newDir: "asc" | "desc" = "asc";
        if (sortField === field) {
            newDir = sortDir === "asc" ? "desc" : "asc";
        }
        setSortField(newField);
        setSortDir(newDir);
        setCurrentPage(1);
        fetchReport(activeSearch, 1, newField, newDir);
    };

    const EXPORT_HEADERS = [
        "Job No",
        "รหัสวัตถุดิบ",
        "Lot No",
        "วันที่เบิก",
        "จน.เบิกออก",
        "วันที่ผลิต",
        "จน. ม้วนผลิต",
        "ผลต่าง",
    ];

    const itemsToRows = (items: MoldingVsMaterialItem[]) =>
        items.map((item) => {
            const diffValue = item.difference != null ? (item.difference === 0 ? 0 : -item.difference) : null;
            return [
                item.jobNo || "-",
                (item.materialCode ?? item.moldingMaterialCode) || "-",
                (item.materialLotNo ?? item.moldingLotNo) || "-",
                item.materialDate || "-",
                item.materialAmount > 0 ? item.materialAmount : "-",
                item.moldingDate || "-",
                item.moldingRolls > 0 ? item.moldingRolls : "-",
                diffValue != null ? diffValue : "-",
            ];
        });

    /** ดึงข้อมูลทั้งหมด (ไม่ paginate) สำหรับ export */
    const fetchAllForExport = async (): Promise<MoldingVsMaterialItem[]> => {
        const params = buildParams(activeSearch, 1, sortField, sortDir, -1);
        const res = await reportService.getMoldingVsMaterial(params);
        if (res.data.success && res.data.data) {
            return res.data.data.items;
        }
        return [];
    };

    const [isExporting, setIsExporting] = useState(false);

    const handleExportExcel = async () => {
        try {
            setIsExporting(true);
            const allItems = await fetchAllForExport();
            if (allItems.length === 0) return alert("ไม่มีข้อมูลสำหรับ Export");

            const rows = itemsToRows(allItems);
            const ws = XLSX.utils.aoa_to_sheet([EXPORT_HEADERS, ...rows]);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Report");
            const d = new Date();
            const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
            XLSX.writeFile(wb, `Production_Report_${stamp}.xlsx`);
        } catch {
            alert("เกิดข้อผิดพลาดในการ Export");
        } finally {
            setIsExporting(false);
        }
    };

    const handleExportPDF = async () => {
        try {
            setIsExporting(true);
            const allItems = await fetchAllForExport();
            if (allItems.length === 0) return alert("ไม่มีข้อมูลสำหรับ Export");

            const rows = itemsToRows(allItems);
            const doc = new jsPDF("landscape", "pt", "a4");
            doc.setFontSize(16);
            doc.text("Production Vs Material Report", 40, 40);

            autoTable(doc, {
                startY: 60,
                head: [EXPORT_HEADERS],
                body: rows,
                styles: { fontSize: 8 },
                headStyles: { fillColor: [52, 114, 247] },
            });

            const d = new Date();
            const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
            doc.save(`Production_Report_${stamp}.pdf`);
        } catch {
            alert("เกิดข้อผิดพลาดในการ Export");
        } finally {
            setIsExporting(false);
        }
    };

    const items = report?.items ?? [];

    return (
        <div className="space-y-6 p-4 md:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center space-x-3">
                    <span className="text-brand-500">
                        <BarChart3 className="h-6 w-6" />
                    </span>
                    <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
                        เปรียบเทียบข้อมูล เบิกวัตถุดิบ - ขึ้นรูปสินค้า
                    </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={handleExportExcel}
                        disabled={isExporting}
                        className={`${btn.base} ${btn.secondary} ${btn.md}`}
                    >
                        <FileText className="h-4 w-4 text-emerald-600" />
                        {isExporting ? "กำลัง Export..." : "Export Excel"}
                    </button>
                    {/* <button
                        onClick={handleExportPDF}
                        disabled={isExporting}
                        className={`${btn.base} ${btn.secondary} ${btn.md}`}
                    >
                        <Download className="h-4 w-4 text-red-500" />
                        {isExporting ? "กำลัง Export..." : "Export PDF"}
                    </button> */}
                </div>
            </div>

            <div className={dt.wrapper}>
                {/* ── Date range label ── */}
                <div className="flex items-center gap-2 rounded-t-xl bg-brand-500 px-4 py-3">
                    <CalendarDays className="h-4 w-4 text-white" />
                    <span className="text-sm font-semibold text-white">
                        ข้อมูลวันที่{" "}
                        <span className="font-bold">{toDisplayDate(activeSearch.startDate)}</span>
                        {" "}ถึงวันที่{" "}
                        <span className="font-bold">{toDisplayDate(activeSearch.endDate)}</span>
                    </span>
                </div>
                <div onClick={() => setIsSearchExpanded((v) => !v)} className={`${dt.searchBar} border-t`}>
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
                                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">Job No. / Lot No.</Label>
                                <Input
                                    name="jobNo"
                                    value={tempSearch.jobNo}
                                    onChange={handleInputChange}
                                    type="text"
                                    placeholder="ระบุเลขที่ Lot/Job"
                                    className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">รหัสสินค้า</Label>
                                <Input
                                    name="productCode"
                                    value={tempSearch.productCode}
                                    onChange={handleInputChange}
                                    type="text"
                                    placeholder="ระบุรหัสสินค้า"
                                    className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                                />
                            </div>
                            <div className="space-y-2 sm:col-span-2 lg:col-span-2">
                                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">วันที่ (จาก – ถึง)</Label>
                                <div className="flex items-center gap-2">
                                    <div className="flex-1">
                                        <QuickDatePickerModal
                                            value={tempSearch.startDate}
                                            onSelect={(date) => handleDateChange("startDate", date)}
                                            placeholder="DD/MM/YYYY"
                                        />
                                    </div>
                                    <span className="shrink-0 text-xs text-gray-400">-</span>
                                    <div className="flex-1">
                                        <QuickDatePickerModal
                                            value={tempSearch.endDate}
                                            onSelect={(date) => handleDateChange("endDate", date)}
                                            placeholder="DD/MM/YYYY"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <Checkbox
                                label="ซ่อนแถวที่ผลต่าง = 0"
                                checked={tempSearch.excludeZeroDiff}
                                onChange={(checked) =>
                                    setTempSearch((prev) => ({ ...prev, excludeZeroDiff: checked }))
                                }
                            />
                            <div className="flex justify-end gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleClearSearch}
                                >
                                    <RotateCcw className="h-4 w-4" />
                                    ล้างค่า
                                </Button>
                                <Button type="submit">
                                    <Search className="h-4 w-4" />
                                    ค้นหา
                                </Button>
                            </div>
                        </div>
                    </form>
                )}

                <div className={dt.scrollArea}>
                    <table className={dt.table}>
                        <thead className={dt.thead}>
                            <tr>
                                <SortableTh field="jobNo" label="Job No" current={sortField} dir={sortDir} onSort={handleSort} center rowSpan={2} />
                                <SortableTh field="materialCode" label="รหัสวัตถุดิบ" current={sortField} dir={sortDir} onSort={handleSort} center rowSpan={2} />
                                <SortableTh field="lotNo" label="Lot No" current={sortField} dir={sortDir} onSort={handleSort} center rowSpan={2} />
                                <th colSpan={2} className="border-b border-r border-gray-200 bg-blue-50 px-4 py-2 text-center text-xs font-bold uppercase tracking-wider text-blue-700 dark:border-gray-700 dark:bg-blue-900/20 dark:text-blue-400">
                                    ข้อมูลการเบิกวัตถุดิบ
                                </th>
                                <th colSpan={2} className="border-b border-r border-gray-200 bg-emerald-50 px-4 py-2 text-center text-xs font-bold uppercase tracking-wider text-emerald-700 dark:border-gray-700 dark:bg-emerald-900/20 dark:text-emerald-400">
                                    ข้อมูลการผลิต
                                </th>
                                <th colSpan={1} className="border-b border-gray-200 bg-amber-50 px-4 py-2 text-center text-xs font-bold uppercase tracking-wider text-amber-700 dark:border-gray-700 dark:bg-amber-900/20 dark:text-amber-400">
                                    ผลต่าง
                                </th>
                            </tr>
                            <tr>
                                <SortableTh field="materialDate" label="วันที่เบิก" current={sortField} dir={sortDir} onSort={handleSort} center />
                                <SortableTh field="materialAmount" label="จน.เบิกออก" current={sortField} dir={sortDir} onSort={handleSort} center />
                                <SortableTh field="moldingDate" label="วันที่ผลิต" current={sortField} dir={sortDir} onSort={handleSort} center />
                                <SortableTh field="moldingRolls" label="จน. ม้วนผลิต" current={sortField} dir={sortDir} onSort={handleSort} center />
                                <SortableTh field="difference" label="ผลต่าง" current={sortField} dir={sortDir} onSort={handleSort} center />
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
                            ) : items.length > 0 ? (
                                items.map((item, idx) => (
                                    <tr key={idx} className={dt.tr}>
                                        <td className={`${dt.tdCenter} font-bold`}>
                                            {item.jobNo || <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={`${dt.tdCenter} font-bold`}>
                                            {(item.materialCode ?? item.moldingMaterialCode) || <span className="text-xs text-gray-400">–</span>}
                                        </td>
                                        <td className={dt.tdCenter}>
                                            {(item.materialLotNo ?? item.moldingLotNo) || <span className="text-xs text-gray-400">–</span>}
                                        </td>

                                        {/* ── ฝั่งเบิกวัตถุดิบ ── */}
                                        <td className={dt.tdCenter}>
                                            {item.materialDate || <span className="text-xs text-gray-400">–</span>}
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
                                        <td className={dt.tdCenter}>
                                            {item.moldingRolls > 0 ? (
                                                <span className="inline-flex min-w-[3rem] items-center justify-center rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 font-bold text-emerald-700">{formatNumber(item.moldingRolls)}</span>
                                            ) : <span className="text-xs text-gray-400">–</span>}
                                        </td>

                                        {/* ── ผลต่าง ── */}
                                        <td className={dt.tdCenter}>
                                            {item.difference != null ? (
                                                (() => {
                                                    const diffValue = item.difference === 0 ? 0 : -item.difference;
                                                    return (
                                                        <span className={
                                                            diffValue > 0 ? "text-success-600 dark:text-success-500 font-bold" :
                                                                diffValue < 0 ? "text-error-600 dark:text-error-500 font-bold" :
                                                                    "font-bold text-gray-700 dark:text-gray-300"
                                                        }>
                                                            {diffValue > 0 ? "+" : ""}{formatNumber(diffValue)}
                                                        </span>
                                                    );
                                                })()
                                            ) : <span className="text-xs text-gray-400">–</span>}
                                        </td>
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
    rowSpan?: number;
}

const SortableTh: React.FC<SortableThProps> = ({ field, label, current, dir, onSort, center, rowSpan }) => (
    <th rowSpan={rowSpan} className={`${center ? dt.thCenter : dt.th} cursor-pointer select-none transition-colors hover:text-gray-900 dark:hover:text-white`} onClick={() => onSort(field)}>
        <div className={`inline-flex items-center gap-1 ${center ? "justify-center" : ""}`}>
            <span>{label}</span>
            <ArrowUpDown size={12} className={current === field ? (dir === "asc" ? "text-brand-500 rotate-0" : "text-brand-500 rotate-180") : "text-gray-300 dark:text-gray-600"} />
        </div>
    </th>
);
