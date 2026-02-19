"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { materialService } from "@/services/materialService";
import { masterService } from "@/services/masterService";
import { jobOrderService } from "@/services/jobOrderService";
import Badge from "@/components/ui/badge/Badge";
import { dt } from "@/styles/dataTable";
import type { JobStatusOption } from "@/types/master";
import type {
  MaterialRequisitionGroupDto,
  MaterialFilterParams,
} from "@/types/production";
import { ChevronDown, ChevronUp, ClipboardList } from "lucide-react";

const PAGE_SIZE = 10;

const EMPTY_SEARCH = {
  jobNo: "",
  productCode: "",
  matId: "",
  lotNo: "",
  startDate: "",
  endDate: "",
  status: "",
};

const STATUS_BADGE: Record<
  string,
  { color: "warning" | "success" | "info" | "error" }
> = {
  PENDING_MAT: { color: "warning" },
  MAT_ISSUED: { color: "info" },
};
const DEFAULT_STATUS_BADGE = { color: "light" as const };

function formatDate(value: string | null | undefined): string {
  if (!value) return "-";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "-";
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export default function MaterialsContent() {
  const router = useRouter();

  // List state
  const [groups, setGroups] = useState<MaterialRequisitionGroupDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Expand/Collapse
  const [expandedJobs, setExpandedJobs] = useState<Record<string, boolean>>({});

  const [jobStatuses, setJobStatuses] = useState<JobStatusOption[]>([]);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [tempSearch, setTempSearch] = useState(EMPTY_SEARCH);
  const [activeSearch, setActiveSearch] = useState(EMPTY_SEARCH);
  const [currentPage, setCurrentPage] = useState(1);

  const toggleExpand = (jobOrderId: string) => {
    setExpandedJobs((prev) => ({
      ...prev,
      [jobOrderId]: !prev[jobOrderId],
    }));
  };

  const fetchList = useCallback(
    async (filters: typeof EMPTY_SEARCH, page: number) => {
      try {
        setIsLoading(true);
        setError(null);

        const params: MaterialFilterParams = { page, pageSize: PAGE_SIZE };
        if (filters.jobNo.trim()) params.jobNo = filters.jobNo.trim();
        if (filters.productCode.trim())
          params.productCode = filters.productCode.trim();
        if (filters.matId.trim()) params.matId = filters.matId.trim();
        if (filters.lotNo.trim()) params.lotNo = filters.lotNo.trim();
        if (filters.startDate) params.startDate = filters.startDate;
        if (filters.endDate) params.endDate = filters.endDate;
        if (filters.status) params.status = filters.status;

        const res = await materialService.getList(params);
        if (res.data.success && res.data.data) {
          const paginated = res.data.data;
          setGroups(paginated.items);
          setTotalCount(paginated.totalCount);
          setTotalPages(paginated.totalPages);
        } else {
          setGroups([]);
          setTotalCount(0);
          setTotalPages(1);
        }
      } catch {
        setError("เกิดข้อผิดพลาดในการโหลดข้อมูล");
        setGroups([]);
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
      .catch(() => {});

    fetchList(EMPTY_SEARCH, 1);
    return () => {
      ignore = true;
    };
  }, [fetchList]);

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
    fetchList(tempSearch, 1);
  };

  const handleClearSearch = () => {
    setTempSearch(EMPTY_SEARCH);
    setActiveSearch(EMPTY_SEARCH);
    setCurrentPage(1);
    fetchList(EMPTY_SEARCH, 1);
  };

  const [isSyncing, setIsSyncing] = useState(false);

  const handleSync = async () => {
    try {
      setIsSyncing(true);
      await jobOrderService.syncJobs();
      await fetchList(activeSearch, currentPage);
    } catch {
      setError("เกิดข้อผิดพลาดในการ Sync ข้อมูล");
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchList(activeSearch, page);
  };

  return (
    <div className="space-y-4 p-4 md:p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <span className="text-slate-500">
            <ClipboardList className="h-6 w-6" />
          </span>
          <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
            รายการเบิกวัตถุดิบ (Materials)
          </h2>
        </div>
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
      </div>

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
            <span className="text-sm font-bold">ค้นหา</span>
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
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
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
              {/* รหัสวัตถุดิบ */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  รหัสวัตถุดิบ
                </label>
                <input
                  name="matId"
                  value={tempSearch.matId}
                  onChange={handleInputChange}
                  type="text"
                  placeholder="ระบุรหัสวัตถุดิบ"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 transition outline-none focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
              {/* Lot No. */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  Lot No.
                </label>
                <input
                  name="lotNo"
                  value={tempSearch.lotNo}
                  onChange={handleInputChange}
                  type="text"
                  placeholder="ระบุหมายเลข Lot"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 transition outline-none focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
              {/* วันที่ผลิตวัตถุดิบ (จาก – ถึง) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  วันที่ผลิตวัตถุดิบ (จาก – ถึง)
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
              {/* สถานะ */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  สถานะ
                </label>
                <select
                  name="status"
                  value={tempSearch.status}
                  onChange={handleInputChange}
                  className="focus:border-brand-500 w-full cursor-pointer rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 transition outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  <option value="">ทั้งหมด</option>
                  {jobStatuses
                    .filter(
                      (s) =>
                        s.statusCode === "PENDING_MAT" ||
                        s.statusCode === "MAT_ISSUED",
                    )
                    .map((s) => (
                      <option key={s.statusCode} value={s.statusCode}>
                        {s.statusName}
                      </option>
                    ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={handleClearSearch}
                className="flex items-center gap-1.5 rounded-lg bg-gray-100 px-5 py-2 text-sm font-bold text-gray-700 transition hover:bg-gray-200 active:scale-95 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                <svg
                  className="h-4 w-4"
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
                ล้างค่า
              </button>
              <button
                type="submit"
                className="bg-brand-500 hover:bg-brand-600 flex items-center gap-1.5 rounded-lg px-7 py-2 text-sm font-bold text-white shadow-md transition active:scale-95"
              >
                <svg
                  className="h-4 w-4"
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
                ค้นหา
              </button>
            </div>
          </form>
        )}

        {/* Table */}
        <div className={dt.scrollArea}>
          <table className={dt.table}>
            <thead className={dt.thead}>
              <tr>
                <th className={`${dt.thCenter} w-12`}></th>
                <th className={dt.th}>Job No.</th>
                <th className={dt.thCenter}>ผลิตสินค้า</th>
                <th className={`${dt.thCenter} w-32`}>รายการเบิก</th>
                <th className={`${dt.thCenter} w-32`}>เบิกรวม (ม้วน)</th>
                <th className={dt.thCenter}>สถานะ</th>
                <th className={`${dt.thCenter} w-24`}>Tool</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className={dt.empty}>
                    กำลังโหลดข้อมูล...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className={dt.empty}>
                    <span className="text-error-500">{error}</span>
                  </td>
                </tr>
              ) : groups.length > 0 ? (
                groups.map((group) => {
                  const badge =
                    STATUS_BADGE[group.statusCode] ?? DEFAULT_STATUS_BADGE;
                  const isExpanded = expandedJobs[group.jobOrderId] ?? false;

                  return (
                    <React.Fragment key={group.jobOrderId}>
                      {/* Group Row */}
                      <tr
                        className={`${dt.tr} ${isExpanded ? "bg-blue-50/50 dark:bg-blue-900/10" : ""}`}
                      >
                        <td className={dt.tdCenter}>
                          <button
                            onClick={() => toggleExpand(group.jobOrderId)}
                            className="rounded-lg border border-transparent p-1 shadow-sm transition-all hover:border-gray-200 hover:bg-white dark:hover:border-gray-600 dark:hover:bg-gray-800"
                          >
                            {isExpanded ? (
                              <ChevronUp
                                size={16}
                                className="text-brand-600"
                              />
                            ) : (
                              <ChevronDown
                                size={16}
                                className="text-gray-400"
                              />
                            )}
                          </button>
                        </td>
                        <td className={dt.td}>
                          <span className="text-brand-600 dark:text-brand-400 font-bold">
                            {group.jobNo}
                          </span>
                        </td>
                        <td className={`${dt.tdCenter} font-bold`}>
                          {group.productCode}
                        </td>
                        <td className={dt.tdCenter}>
                          <span className="text-sm font-semibold italic text-gray-500 dark:text-gray-400">
                            {group.itemCount} รายการ
                          </span>
                        </td>
                        <td className={dt.tdCenter}>
                          <span className="rounded-full border border-orange-100 bg-orange-50 px-3 py-1 font-bold text-orange-600 dark:border-orange-800 dark:bg-orange-900/20 dark:text-orange-400">
                            {group.totalAmount}
                          </span>
                        </td>
                        <td className={dt.tdCenter}>
                          <Badge
                            variant="light"
                            color={badge.color}
                            size="sm"
                          >
                            {group.statusName}
                          </Badge>
                        </td>
                        <td className={dt.td}>
                          <div className="flex items-center justify-center">
                            {group.statusCode === "PENDING_MAT" && (
                              <button
                                title="สร้างใบเบิกวัตถุดิบ"
                                onClick={() =>
                                  router.push(
                                    `/production/materials/${group.jobOrderId}`,
                                  )
                                }
                                className="border-success-200 bg-success-50 text-success-600 hover:border-success-600 hover:bg-success-600 dark:border-success-800 dark:bg-success-900/30 dark:text-success-400 flex items-center justify-center rounded-lg border p-2 shadow-sm transition hover:text-white active:scale-90"
                              >
                                <svg
                                  className="h-4 w-4"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                  strokeWidth={2.5}
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M12 4v16m8-8H4"
                                  />
                                </svg>
                              </button>
                            )}
                            {group.statusCode === "MAT_ISSUED" && (
                              <button
                                title="แก้ไขใบเบิกวัตถุดิบ"
                                onClick={() =>
                                  router.push(
                                    `/production/materials/${group.jobOrderId}`,
                                  )
                                }
                                className="flex items-center justify-center rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-600 shadow-sm transition hover:border-blue-600 hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                              >
                                <svg
                                  className="h-4 w-4"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                  strokeWidth={2.5}
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z"
                                  />
                                </svg>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Detail Row */}
                      {isExpanded && (
                        <tr>
                          <td
                            colSpan={7}
                            className="bg-gray-50/30 px-8 py-4 dark:bg-gray-900/20"
                          >
                            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800/50">
                              <table className="w-full border-collapse text-left text-xs">
                                <thead className="bg-gray-900 text-white dark:bg-gray-950">
                                  <tr>
                                    <th className="w-24 px-6 py-2.5 text-center font-black uppercase">
                                      ลำดับที่
                                    </th>
                                    <th className="px-6 py-2.5 font-black uppercase">
                                      รหัสวัตถุดิบ
                                    </th>
                                    <th className="px-6 py-2.5 font-black">
                                      Lot No.
                                    </th>
                                    <th className="px-6 py-2.5 text-center font-black uppercase">
                                      วันที่ผลิตวัตถุดิบ
                                    </th>
                                    <th className="px-6 py-2.5 text-center font-black uppercase">
                                      จำนวน (ม้วน)
                                    </th>
                                    <th className="px-6 py-2.5 font-black uppercase">
                                      หมายเหตุ
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 font-medium italic text-gray-600 dark:divide-gray-700 dark:text-gray-300">
                                  {group.items.length > 0 ? (
                                    group.items.map((item, idx) => (
                                      <tr
                                        key={item.id}
                                        className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/30"
                                      >
                                        <td className="px-6 py-3 text-center font-bold text-gray-400 dark:text-gray-500">
                                          {idx + 1}
                                        </td>
                                        <td className="px-6 py-3 font-bold text-gray-800 dark:text-white/90">
                                          {item.materialCode ?? "-"}
                                        </td>
                                        <td className="px-6 py-3">
                                          {item.lotNo ?? "-"}
                                        </td>
                                        <td className="px-6 py-3 text-center">
                                          {formatDate(item.productionDate)}
                                        </td>
                                        <td className="px-6 py-3 text-center font-black text-orange-600 dark:text-orange-400">
                                          {item.amount ?? 0}
                                        </td>
                                        <td className="max-w-[200px] truncate px-6 py-3">
                                          {item.remark || "-"}
                                        </td>
                                      </tr>
                                    ))
                                  ) : (
                                    <tr>
                                      <td
                                        colSpan={6}
                                        className="px-6 py-6 text-center text-gray-400 not-italic dark:text-gray-500"
                                      >
                                        ยังไม่มีรายการเบิกวัตถุดิบ
                                      </td>
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className={dt.empty}>
                    ไม่พบข้อมูลที่ค้นหา...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalCount > 0 && (
          <div className={dt.footer}>
            <span className={dt.footerText}>
              Showing {totalCount} Job Groups
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => handlePageChange(Math.max(currentPage - 1, 1))}
                disabled={currentPage === 1}
                className={dt.navBtn}
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={
                      currentPage === page ? dt.pageBtnActive : dt.pageBtn
                    }
                  >
                    {page}
                  </button>
                ),
              )}
              <button
                onClick={() =>
                  handlePageChange(Math.min(currentPage + 1, totalPages))
                }
                disabled={currentPage === totalPages}
                className={dt.navBtn}
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
