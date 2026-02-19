"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { jobOrderService } from "@/services/jobOrderService";
import { masterService } from "@/services/masterService";
import Badge from "@/components/ui/badge/Badge";
import { dt } from "@/styles/dataTable";
import type { JobStatusOption } from "@/types/master";
import type { JobOrderItem, JobOrderFilterParams } from "@/types/production";
import { ClipboardList } from "lucide-react";

const PAGE_SIZE = 10;

const DEFAULT_STATUS = "PENDING_MAT,MAT_ISSUED";

const EMPTY_SEARCH = {
  jobNo: "",
  productCode: "",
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
  IN_PRODUCTION: { color: "success" },
  COMPLETED: { color: "error" },
};
const DEFAULT_STATUS_BADGE = { color: "light" as const };

function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export default function MaterialsContent() {
  const router = useRouter();

  // List state
  const [jobs, setJobs] = useState<JobOrderItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [jobStatuses, setJobStatuses] = useState<JobStatusOption[]>([]);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [tempSearch, setTempSearch] = useState(EMPTY_SEARCH);
  const [activeSearch, setActiveSearch] = useState(EMPTY_SEARCH);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchList = useCallback(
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
        // ถ้าเลือกสถานะเฉพาะ ใช้ค่านั้น ไม่งั้นใช้ default PENDING_MAT,MAT_ISSUED
        params.status = filters.status || DEFAULT_STATUS;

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

  const indexOfFirst = (currentPage - 1) * PAGE_SIZE;
  const indexOfLast = Math.min(indexOfFirst + PAGE_SIZE, totalCount);

  // กรองเฉพาะ PENDING_MAT และ MAT_ISSUED สำหรับ dropdown สถานะ
  const filteredStatuses = jobStatuses.filter(
    (s) => s.statusCode === "PENDING_MAT" || s.statusCode === "MAT_ISSUED",
  );

  return (
    <div className="space-y-4 p-4 md:p-6 ">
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
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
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
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  วันที่สั่งผลิต (จาก – ถึง)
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
                  {filteredStatuses.map((s) => (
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
                <th className={`${dt.thCenter} w-36`}>Job No.</th>
                <th className={dt.th}>รายละเอียดสินค้า</th>
                <th className={`${dt.th} w-40`}>จำนวนสั่งผลิต</th>
                <th className={`${dt.th} w-40`}>วันที่สั่งผลิต</th>
                <th className={`${dt.thCenter} w-36`}>สถานะ</th>
                <th className={`${dt.thCenter} w-20`}>Tool</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className={dt.empty}>
                    กำลังโหลดข้อมูล...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className={dt.empty}>
                    <span className="text-error-500">{error}</span>
                  </td>
                </tr>
              ) : jobs.length > 0 ? (
                jobs.map((job) => {
                  const badge =
                    STATUS_BADGE[job.statusCode] ?? DEFAULT_STATUS_BADGE;
                  return (
                    <tr key={job.id} className={dt.tr}>
                      <td className={dt.tdCenter}>
                        <span className="text-brand-600 dark:text-brand-400 font-bold">
                          {job.jobNo}
                        </span>
                      </td>
                      <td className={dt.td}>
                        <div className="font-semibold text-gray-800 dark:text-white/90">
                          {job.productCode}
                        </div>
                        <div className="text-[11px] text-gray-400 italic dark:text-gray-500">
                          รหัสย่อ : {job.shortCode}
                        </div>
                      </td>
                      <td className={`${dt.td} font-medium`}>
                        {job.quantity.toLocaleString()} ชิ้น
                      </td>
                      <td className={dt.tdMuted}>
                        {formatDate(job.orderDate)}
                      </td>
                      <td className={dt.tdCenter}>
                        <Badge variant="light" color={badge.color} size="sm">
                          {job.statusName}
                        </Badge>
                      </td>
                      <td className={dt.td}>
                        <div className="flex items-center justify-center">
                          {job.statusCode === "PENDING_MAT" && (
                            <button
                              title="สร้างใบเบิกวัตถุดิบ"
                              onClick={() =>
                                router.push(
                                  `/production/materials/${job.id}`,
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
                          {job.statusCode === "MAT_ISSUED" && (
                            <button
                              title="แก้ไขใบเบิกวัตถุดิบ"
                              onClick={() =>
                                router.push(
                                  `/production/materials/${job.id}`,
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
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className={dt.empty}>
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
              Showing {indexOfFirst + 1}–{indexOfLast} of {totalCount} entries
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
