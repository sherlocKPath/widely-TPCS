"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import Badge from "@/components/ui/badge/Badge";
import { masterService } from "@/services/masterService";
import { jobOrderService } from "@/services/jobOrderService";
import { dt } from "@/styles/dataTable";
import type { JobStatusOption } from "@/types/master";
import type { JobOrderItem, JobOrderFilterParams, VacRecordItem, CutRecordItem, DemoldRecordItem } from "@/types/production";
import {
  Search,
  Plus,
  Package,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  RefreshCw,
  Loader2,
} from "lucide-react";
import TableLoader from "@/components/ui/TableLoader";
import Pagination from "@/components/ui/pagination/Pagination";
import DatePickerModal from "@/components/ui/datepicker/DatePickerModal";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePermission } from "@/hooks/usePermission";

const PAGE_SIZE = 10;

const STATUS_BADGE: Record<
  string,
  { color: "warning" | "success" | "info" | "error" }
> = {
  PENDING_MAT: { color: "warning" },
  MAT_ISSUED: { color: "info" },
  IN_PRODUCTION: { color: "success" },
  COMPLETED: { color: "error" },
};
const DEFAULT_STATUS_BADGE = { color: "light" as const };

const EMPTY_SEARCH = {
  jobNo: "",
  productCode: "",
  startDate: "",
  endDate: "",
  status: "",
};

function formatDate(value: string | null | undefined): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatDecimal(value: number | null, decimals = 2): string {
  if (value == null) return "-";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function readUrlState(): { page: number; search: typeof EMPTY_SEARCH } {
  if (typeof window === "undefined") {
    return { page: 1, search: EMPTY_SEARCH };
  }
  const params = new URLSearchParams(window.location.search);
  const page = Math.max(1, parseInt(params.get("page") || "1", 10) || 1);
  return {
    page,
    search: {
      jobNo: params.get("jobNo") || "",
      productCode: params.get("productCode") || "",
      startDate: params.get("startDate") || "",
      endDate: params.get("endDate") || "",
      status: params.get("status") || "",
    },
  };
}

export default function JobOrdersContent() {
  const router = useRouter();
  const pathname = usePathname();
  const { canCreate } = usePermission("/production/job-orders");

  const [currentPage, setCurrentPage] = useState(() => readUrlState().page);
  const [activeSearch, setActiveSearch] = useState(() => readUrlState().search);

  const [jobs, setJobs] = useState<JobOrderItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [jobStatuses, setJobStatuses] = useState<JobStatusOption[]>([]);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [tempSearch, setTempSearch] = useState(activeSearch);
  const [expandedJobs, setExpandedJobs] = useState<Record<string, boolean>>({});
  const [vacRecords, setVacRecords] = useState<Record<string, VacRecordItem[]>>({});
  const [vacLoading, setVacLoading] = useState<Record<string, boolean>>({});
  const [cutRecords, setCutRecords] = useState<Record<string, CutRecordItem[]>>({});
  const [cutLoading, setCutLoading] = useState<Record<string, boolean>>({});
  const [demoldRecords, setDemoldRecords] = useState<Record<string, DemoldRecordItem[]>>({});
  const [demoldLoading, setDemoldLoading] = useState<Record<string, boolean>>({});

  const fetchVacRecords = useCallback(async (jobId: string) => {
    setVacLoading((prev) => ({ ...prev, [jobId]: true }));
    try {
      const res = await jobOrderService.getVacRecords(jobId);
      const data = res.data.success && res.data.data ? res.data.data : [];
      setVacRecords((prev) => ({ ...prev, [jobId]: data }));
    } catch {
      setVacRecords((prev) => ({ ...prev, [jobId]: [] }));
    } finally {
      setVacLoading((prev) => ({ ...prev, [jobId]: false }));
    }
  }, []);

  const fetchCutRecords = useCallback(async (jobId: string) => {
    setCutLoading((prev) => ({ ...prev, [jobId]: true }));
    try {
      const res = await jobOrderService.getCutRecords(jobId);
      const data = res.data.success && res.data.data ? res.data.data : [];
      setCutRecords((prev) => ({ ...prev, [jobId]: data }));
    } catch {
      setCutRecords((prev) => ({ ...prev, [jobId]: [] }));
    } finally {
      setCutLoading((prev) => ({ ...prev, [jobId]: false }));
    }
  }, []);

  const fetchDemoldRecords = useCallback(async (jobId: string) => {
    setDemoldLoading((prev) => ({ ...prev, [jobId]: true }));
    try {
      const res = await jobOrderService.getDemoldRecords(jobId);
      const data = res.data.success && res.data.data ? res.data.data : [];
      setDemoldRecords((prev) => ({ ...prev, [jobId]: data }));
    } catch {
      setDemoldRecords((prev) => ({ ...prev, [jobId]: [] }));
    } finally {
      setDemoldLoading((prev) => ({ ...prev, [jobId]: false }));
    }
  }, []);

  const toggleExpand = (jobId: string) => {
    const willOpen = !expandedJobs[jobId];
    setExpandedJobs((prev) => ({ ...prev, [jobId]: willOpen }));
    if (willOpen) {
      if (vacRecords[jobId] == null && !vacLoading[jobId]) {
        fetchVacRecords(jobId);
      }
      if (cutRecords[jobId] == null && !cutLoading[jobId]) {
        fetchCutRecords(jobId);
      }
      if (demoldRecords[jobId] == null && !demoldLoading[jobId]) {
        fetchDemoldRecords(jobId);
      }
    }
  };

  useEffect(() => {
    const params = new URLSearchParams();
    if (currentPage > 1) params.set("page", String(currentPage));
    if (activeSearch.jobNo) params.set("jobNo", activeSearch.jobNo);
    if (activeSearch.productCode)
      params.set("productCode", activeSearch.productCode);
    if (activeSearch.startDate)
      params.set("startDate", activeSearch.startDate);
    if (activeSearch.endDate) params.set("endDate", activeSearch.endDate);
    if (activeSearch.status) params.set("status", activeSearch.status);
    const qs = params.toString();
    const newUrl = qs ? `${pathname}?${qs}` : pathname;
    const current = window.location.pathname + window.location.search;
    if (current !== newUrl) {
      window.history.replaceState(null, "", newUrl);
    }
  }, [currentPage, activeSearch, pathname]);

  const fetchJobOrders = useCallback(
    async (filters: typeof EMPTY_SEARCH, page: number) => {
      try {
        setIsLoading(true);
        setError(null);

        const params: JobOrderFilterParams = { page, pageSize: PAGE_SIZE };
        if (filters.jobNo.trim()) params.jobNo = filters.jobNo.trim();
        if (filters.productCode.trim())
          params.productCode = filters.productCode.trim();
        if (filters.startDate) params.startDate = filters.startDate;
        if (filters.endDate) params.endDate = filters.endDate;
        if (filters.status) params.status = filters.status;

        const res = await jobOrderService.getJobOrders(params);

        if (res.data.success && res.data.data) {
          const paginated = res.data.data;
          setJobs(paginated.items);
          setTotalCount(paginated.totalCount);
          setTotalPages(paginated.totalPages);
        } else {
          setJobs([]);
          setTotalCount(0);
          setTotalPages(1);
        }
      } catch {
        setError("เกิดข้อผิดพลาดในการโหลดข้อมูล");
        setJobs([]);
        setTotalCount(0);
        setTotalPages(1);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let ignore = false;
    masterService
      .getJobStatuses()
      .then((res) => {
        if (!ignore && res.data.success && res.data.data) {
          setJobStatuses(res.data.data);
        }
      })
      .catch(() => { });

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    fetchJobOrders(activeSearch, currentPage);
  }, [fetchJobOrders, activeSearch, currentPage]);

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
    setIsSearchExpanded(false);
    setActiveSearch(tempSearch);
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setTempSearch(EMPTY_SEARCH);
    setActiveSearch(EMPTY_SEARCH);
    setCurrentPage(1);
  };

  const [isSyncing, setIsSyncing] = useState(false);

  const handleSync = async () => {
    try {
      setIsSyncing(true);
      await jobOrderService.syncJobs();
      await fetchJobOrders(activeSearch, currentPage);
    } catch {
      setError("เกิดข้อผิดพลาดในการ Sync ข้อมูล");
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <div className="space-y-4 p-4 md:p-6 ">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-brand-500">
            <Package className="h-8 w-8" />
          </span>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-white/90">
            รายการสั่งผลิต (Job Order)
          </h2>
        </div>
        {canCreate && (
          <button
            onClick={handleSync}
            disabled={isSyncing || isLoading}
            className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600 shadow-sm transition hover:bg-gray-50 active:scale-95 disabled:opacity-50 dark:border-gray-700 dark:bg-white/[0.05] dark:text-gray-300 dark:hover:bg-white/[0.08]"
          >
            <svg
              className={`h-4 w-4 ${isSyncing ? "text-brand-500 animate-spin" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            <span>{isSyncing ? "กำลัง Sync..." : "Sync Job"}</span>
          </button>
        )}
      </div>

      {/* Search + Table container */}
      <div className={dt.wrapper}>
        {/* Expandable Search Bar */}
        <div
          onClick={() => setIsSearchExpanded((v) => !v)}
          className={dt.searchBar}
        >
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
            <Search className="text-brand-500 h-4 w-4" />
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
            <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_1fr]">
              {/* Job No. */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  Job No.
                </Label>
                <Input
                  name="jobNo"
                  value={tempSearch.jobNo}
                  onChange={handleInputChange}
                  placeholder="ระบุเลขที่ Job"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>

              {/* รหัสสินค้า */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  รหัสสินค้า
                </Label>
                <Input
                  name="productCode"
                  value={tempSearch.productCode}
                  onChange={handleInputChange}
                  placeholder="ระบุรหัสสินค้า"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>

              {/* วันที่สั่งผลิต (จาก - ถึง) — span 2 columns */}
              <div className="space-y-2 sm:col-span-2 lg:col-span-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  วันที่สั่งผลิต (จาก - ถึง)
                </Label>
                <div className="flex items-center gap-2">
                  <DatePickerModal
                    value={tempSearch.startDate}
                    onSelect={(v) => handleDateChange("startDate", v)}
                    maxDate={new Date()}
                  />
                  <span className="shrink-0 text-xs text-gray-400">-</span>
                  <DatePickerModal
                    value={tempSearch.endDate}
                    onSelect={(v) => handleDateChange("endDate", v)}
                    maxDate={new Date()}
                  />
                </div>
              </div>

              {/* สถานะ */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  สถานะ
                </Label>
                <Select
                  value={tempSearch.status || "ALL"}
                  onValueChange={(v) =>
                    setTempSearch((prev) => ({
                      ...prev,
                      status: v === "ALL" ? "" : v,
                    }))
                  }
                >
                  <SelectTrigger className="focus:border-brand-500 w-full cursor-pointer rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition dark:border-gray-700 dark:bg-gray-900 dark:text-white">
                    <SelectValue placeholder="ทั้งหมด" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">ทั้งหมด</SelectItem>
                    {jobStatuses.map((s) => (
                      <SelectItem key={s.statusCode} value={s.statusCode}>
                        {s.statusName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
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
          </form>
        )}

        {/* Table */}
        <div className={dt.scrollArea}>
          <table className={dt.table}>
            <thead className={dt.thead}>
              <tr>
                <th className={`${dt.thCenter} w-12`}></th>
                <th className={`${dt.thCenter} w-36`}>Job No.</th>
                <th className={dt.th}>รายละเอียดสินค้า</th>
                <th className={`${dt.th} w-40`}>จำนวนสั่งผลิต (ชิ้น)</th>
                <th className={`${dt.th} w-40`}>วันที่สั่งผลิต</th>
                <th className={`${dt.thCenter} w-28`}>เบิกรวม (ม้วน)</th>
                <th className={`${dt.thCenter} w-28`}>จน. เฟรม แวค</th>
                <th className={`${dt.thCenter} w-24`}>จน. ตัด</th>
                <th className={`${dt.thCenter} w-24`}>จน. แกะ</th>
                <th className={`${dt.thCenter} w-36`}>สถานะ</th>
                <th className={`${dt.thCenter} w-20`}>จัดการ</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {isLoading ? (
                <TableLoader colSpan={11} />
              ) : error ? (
                <tr>
                  <td colSpan={11} className={dt.empty}>
                    <span className="text-error-500">{error}</span>
                  </td>
                </tr>
              ) : jobs.length > 0 ? (
                jobs.map((job) => {
                  const badge =
                    STATUS_BADGE[job.statusCode] ?? DEFAULT_STATUS_BADGE;
                  const fmtCount = (v: number | null) =>
                    v == null ? "-" : v.toLocaleString();
                  const isExpanded = expandedJobs[job.id] ?? false;
                  return (
                    <React.Fragment key={job.id}>
                      <tr
                        className={`${dt.tr} ${isExpanded ? "bg-blue-50/50 dark:bg-blue-900/10" : ""}`}
                      >
                        <td className={dt.tdCenter}>
                          <button
                            onClick={() => toggleExpand(job.id)}
                            className="rounded-lg border border-transparent p-1 shadow-sm transition-all hover:border-gray-200 hover:bg-white dark:hover:border-gray-600 dark:hover:bg-gray-800"
                          >
                            {isExpanded ? (
                              <ChevronUp size={16} className="text-brand-600" />
                            ) : (
                              <ChevronDown
                                size={16}
                                className="text-gray-400"
                              />
                            )}
                          </button>
                        </td>
                        <td className={dt.tdCenter}>
                          <span className="text-brand-600 dark:text-brand-400 font-bold">
                            {job.jobNo}
                          </span>
                        </td>
                        <td className={dt.td}>
                          <div className="font-bold text-gray-800 dark:text-white/90">
                            {job.productCode}
                          </div>
                          <div className="text-[11px] italic text-gray-500 dark:text-gray-400">
                            รหัสย่อ : {job.shortCode}
                          </div>
                        </td>
                        <td className={`${dt.td} font-semibold`}>
                          {job.quantity.toLocaleString()}
                        </td>
                        <td className={dt.tdMuted}>
                          {formatDate(job.orderDate)}
                        </td>
                        <td
                          className={`${dt.tdCenter} font-semibold ${job.rollCount == null ? "text-gray-400" : ""}`}
                        >
                          {job.rollCount == null ? "-" : job.rollCount}
                        </td>
                        <td
                          className={`${dt.tdCenter} font-semibold ${job.vacPieces == null ? "text-gray-400" : ""}`}
                        >
                          {fmtCount(job.vacPieces)}
                        </td>
                        <td
                          className={`${dt.tdCenter} font-semibold ${job.cutPieces == null ? "text-gray-400" : ""}`}
                        >
                          {fmtCount(job.cutPieces)}
                        </td>
                        <td
                          className={`${dt.tdCenter} font-semibold ${job.demoldPieces == null ? "text-gray-400" : ""}`}
                        >
                          {fmtCount(job.demoldPieces)}
                        </td>
                        <td className={dt.tdCenter}>
                          <Badge variant="light" color={badge.color} size="sm">
                            {job.statusName}
                          </Badge>
                        </td>
                        <td className={dt.td}>
                          <div className="flex items-center justify-center gap-2">
                            {canCreate && (job.statusCode === "PENDING_MAT" ||
                              job.statusCode === "MAT_ISSUED") && (
                                <button
                                  title={
                                    job.statusCode === "PENDING_MAT"
                                      ? "สร้างใบเบิกวัตถุดิบ"
                                      : "แก้ไขใบเบิกวัตถุดิบ"
                                  }
                                  onClick={() =>
                                    router.push(`/production/materials/${job.id}`)
                                  }
                                  className="border-success-200 bg-success-50 text-success-600 hover:border-success-600 hover:bg-success-600 dark:border-success-800 dark:bg-success-900/30 dark:text-success-400 flex items-center justify-center rounded-lg border p-2 shadow-sm transition hover:text-white active:scale-90"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr>
                          <td
                            colSpan={11}
                            className="bg-gray-50/30 px-8 py-4 dark:bg-gray-900/20"
                          >
                            <div className="space-y-4">
                              <VacRecordsTable
                                records={vacRecords[job.id]}
                                isLoading={vacLoading[job.id] ?? false}
                              />
                              <CutRecordsTable
                                records={cutRecords[job.id]}
                                isLoading={cutLoading[job.id] ?? false}
                              />
                              <DemoldRecordsTable
                                records={demoldRecords[job.id]}
                                isLoading={demoldLoading[job.id] ?? false}
                              />
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={11} className={dt.empty}>
                    ไม่พบข้อมูลที่ค้นหา...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          pageSize={PAGE_SIZE}
          onPageChange={handlePageChange}
        />
      </div>
    </div>
  );
}

function VacRecordsTable({
  records,
  isLoading,
}: {
  records: VacRecordItem[] | undefined;
  isLoading: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800/50">
      <div className="bg-gray-900 px-4 py-2 text-sm font-bold text-white dark:bg-gray-950">
        ข้อมูลการแวค
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="bg-gray-50 dark:bg-white/[0.03]">
            <tr className="text-gray-600 dark:text-gray-300">
              <th className="border-b border-gray-200 px-3 py-2 text-center font-bold dark:border-gray-700">
                #
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-left font-bold dark:border-gray-700">
                วันที่ผลิต
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-left font-bold dark:border-gray-700">
                รหัสเครื่อง
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-left font-bold dark:border-gray-700">
                รหัสวัตถุดิบ
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-left font-bold dark:border-gray-700">
                Lot ม้วน
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-left font-bold dark:border-gray-700">
                วันที่ผลิตม้วน
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-bold dark:border-gray-700">
                จน.ม้วน
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-bold dark:border-gray-700">
                น้ำหนักรวม
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-bold dark:border-gray-700">
                จำนวน A
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-bold dark:border-gray-700">
                จำนวน B
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-bold dark:border-gray-700">
                จำนวน เสีย
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-700 dark:divide-gray-800 dark:text-gray-300">
            {isLoading ? (
              <tr>
                <td
                  colSpan={11}
                  className="px-3 py-6 text-center text-gray-500 dark:text-gray-400"
                >
                  <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                  กำลังโหลด...
                </td>
              </tr>
            ) : !records || records.length === 0 ? (
              <tr>
                <td
                  colSpan={11}
                  className="px-3 py-6 text-center text-gray-500 dark:text-gray-400"
                >
                  ไม่พบข้อมูลการแวค
                </td>
              </tr>
            ) : (
              records.map((r, idx) => (
                <tr
                  key={`${r.lotNo ?? ""}|${r.materialCode ?? ""}|${r.materialProductionDate ?? ""}|${idx}`}
                  className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/30"
                >
                  <td className="px-3 py-2 text-center">{idx + 1}</td>
                  <td className="px-3 py-2">{formatDate(r.productionDate)}</td>
                  <td className="px-3 py-2">{r.machineCode ?? "-"}</td>
                  <td className="px-3 py-2">{r.materialCode ?? "-"}</td>
                  <td className="px-3 py-2">{r.lotNo ?? "-"}</td>
                  <td className="px-3 py-2">
                    {formatDate(r.materialProductionDate)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatDecimal(r.rollQty)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatDecimal(r.weight)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatDecimal(r.qtyA)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatDecimal(r.qtyB)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatDecimal(r.qtyDefect)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CutRecordsTable({
  records,
  isLoading,
}: {
  records: CutRecordItem[] | undefined;
  isLoading: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800/50">
      <div className="bg-gray-900 px-4 py-2 text-sm font-bold text-white dark:bg-gray-950">
        ข้อมูลการตัด
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="bg-gray-50 dark:bg-white/[0.03]">
            <tr className="text-gray-600 dark:text-gray-300">
              <th className="border-b border-gray-200 px-3 py-2 text-center font-bold dark:border-gray-700">
                #
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-left font-bold dark:border-gray-700">
                วันที่ผลิต
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-left font-bold dark:border-gray-700">
                รหัสเครื่อง
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-bold dark:border-gray-700">
                จำนวน A
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-bold dark:border-gray-700">
                จำนวน B
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-bold dark:border-gray-700">
                จำนวน เสีย
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-700 dark:divide-gray-800 dark:text-gray-300">
            {isLoading ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-6 text-center text-gray-500 dark:text-gray-400"
                >
                  <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                  กำลังโหลด...
                </td>
              </tr>
            ) : !records || records.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-6 text-center text-gray-500 dark:text-gray-400"
                >
                  ไม่พบข้อมูลการตัด
                </td>
              </tr>
            ) : (
              records.map((r, idx) => (
                <tr
                  key={`${r.cuttingDate}|${r.machineCode ?? ""}|${idx}`}
                  className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/30"
                >
                  <td className="px-3 py-2 text-center">{idx + 1}</td>
                  <td className="px-3 py-2">{formatDate(r.cuttingDate)}</td>
                  <td className="px-3 py-2">{r.machineCode ?? "-"}</td>
                  <td className="px-3 py-2 text-right">
                    {formatDecimal(r.qtyA)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatDecimal(r.qtyB)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatDecimal(r.qtyDefect)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DemoldRecordsTable({
  records,
  isLoading,
}: {
  records: DemoldRecordItem[] | undefined;
  isLoading: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800/50">
      <div className="bg-gray-900 px-4 py-2 text-sm font-bold text-white dark:bg-gray-950">
        ข้อมูลการแกะ
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="bg-gray-50 dark:bg-white/[0.03]">
            <tr className="text-gray-600 dark:text-gray-300">
              <th className="border-b border-gray-200 px-3 py-2 text-center font-bold dark:border-gray-700">
                #
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-left font-bold dark:border-gray-700">
                วันที่ผลิต
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-bold dark:border-gray-700">
                Pack Size
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-bold dark:border-gray-700">
                จำนวน A
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-bold dark:border-gray-700">
                จำนวน B
              </th>
              <th className="border-b border-gray-200 px-3 py-2 text-right font-bold dark:border-gray-700">
                จำนวน เสีย
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-700 dark:divide-gray-800 dark:text-gray-300">
            {isLoading ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-6 text-center text-gray-500 dark:text-gray-400"
                >
                  <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                  กำลังโหลด...
                </td>
              </tr>
            ) : !records || records.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-6 text-center text-gray-500 dark:text-gray-400"
                >
                  ไม่พบข้อมูลการแกะ
                </td>
              </tr>
            ) : (
              records.map((r, idx) => (
                <tr
                  key={`${r.demoldDate}|${r.packSizeAmount}|${idx}`}
                  className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/30"
                >
                  <td className="px-3 py-2 text-center">{idx + 1}</td>
                  <td className="px-3 py-2">{formatDate(r.demoldDate)}</td>
                  <td className="px-3 py-2 text-right">
                    {r.packSizeAmount.toLocaleString()} ชิ้น
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatDecimal(r.qtyA)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatDecimal(r.qtyB)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatDecimal(r.qtyDefect)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
