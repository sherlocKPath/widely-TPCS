"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { materialService } from "@/services/materialService";
import { masterService } from "@/services/masterService";
import Badge from "@/components/ui/badge/Badge";
import { dt } from "@/styles/dataTable";
import type { JobStatusOption } from "@/types/master";
import type {
  MaterialFilterParams,
  MaterialRequisitionGroupDto,
} from "@/types/production";
import { ClipboardList } from "lucide-react";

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
  IN_PRODUCTION: { color: "success" },
  COMPLETED: { color: "error" },
};
const DEFAULT_STATUS_BADGE = { color: "light" as const };

export default function MaterialsContent() {
  const router = useRouter();

  // List state
  const [groups, setGroups] = useState<MaterialRequisitionGroupDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedJobs, setExpandedJobs] = useState<Record<string, boolean>>({});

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

  const handleRefresh = () => fetchList(activeSearch, currentPage);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchList(activeSearch, page);
  };

  const toggleExpand = (jobNo: string) => {
    setExpandedJobs((prev) => ({ ...prev, [jobNo]: !prev[jobNo] }));
  };

  const handleEdit = (group: MaterialRequisitionGroupDto) => {
    router.push(`/production/materials/${group.jobOrderId}`);
  };

  const indexOfFirst = (currentPage - 1) * PAGE_SIZE;
  const indexOfLast = Math.min(indexOfFirst + PAGE_SIZE, totalCount);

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
          onClick={handleRefresh}
          disabled={isLoading}
          className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600 shadow-sm transition hover:bg-gray-50 active:scale-95 disabled:opacity-50 dark:border-gray-700 dark:bg-white/[0.05] dark:text-gray-300 dark:hover:bg-white/[0.08]"
        >
          <svg
            className={`h-4 w-4 ${isLoading ? "text-brand-500 animate-spin" : ""}`}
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
          <span>{isLoading ? "กำลังโหลด..." : "รีเฟรชข้อมูล"}</span>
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
              {[
                {
                  name: "jobNo",
                  label: "Job No.",
                  placeholder: "ระบุเลขที่ Job",
                },
                {
                  name: "productCode",
                  label: "รหัสสินค้า",
                  placeholder: "ระบุรหัสสินค้า",
                },
                {
                  name: "matId",
                  label: "รหัสวัตถุดิบ",
                  placeholder: "ระบุรหัสวัตถุดิบ",
                },
                {
                  name: "lotNo",
                  label: "Lot No.",
                  placeholder: "ระบุหมายเลข Lot",
                },
              ].map((f) => (
                <div key={f.name} className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                    {f.label}
                  </label>
                  <input
                    name={f.name}
                    value={tempSearch[f.name as keyof typeof tempSearch]}
                    onChange={handleInputChange}
                    type="text"
                    placeholder={f.placeholder}
                    className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 transition outline-none focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  />
                </div>
              ))}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  วันที่ผลิต (จาก – ถึง)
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
                  {jobStatuses.map((s) => (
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
                <th className="w-10 px-5 py-3.5"></th>
                <th className={`${dt.th} w-36`}>Job No.</th>
                <th className={dt.th}>ผลิตสินค้า</th>
                <th className={`${dt.thCenter} w-32`}>รายการเบิก</th>
                <th className={`${dt.thCenter} w-36`}>เบิกรวม (ม้วน)</th>
                <th className={`${dt.thCenter} w-36`}>สถานะ</th>
                <th className={`${dt.thCenter} w-20`}>Tool</th>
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
                  const isExpanded = expandedJobs[group.jobNo] ?? false;
                  return (
                    <React.Fragment key={group.jobNo}>
                      <tr
                        className={`${dt.tr} ${isExpanded ? "bg-blue-50/20 dark:bg-white/[0.04]" : ""}`}
                      >
                        <td className="px-5 py-4 text-center">
                          <button
                            onClick={() => toggleExpand(group.jobNo)}
                            className="hover:text-brand-500 p-1 text-gray-400 transition-colors"
                          >
                            <svg
                              className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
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
                          </button>
                        </td>
                        <td className={dt.td}>
                          <span className="text-brand-600 dark:text-brand-400 font-bold">
                            {group.jobNo}
                          </span>
                        </td>
                        <td className={dt.td}>
                          <div className="font-semibold text-gray-800 dark:text-white/90">
                            {group.productCode}
                          </div>
                          <div className="text-[11px] text-gray-400 italic dark:text-gray-500">
                            รหัสย่อ: {group.shortCode}
                          </div>
                        </td>
                        <td className={dt.tdCenter}>
                          <span className="text-gray-500 italic dark:text-gray-400">
                            {group.itemCount} รายการ
                          </span>
                        </td>
                        <td className={dt.tdCenter}>
                          <span className="inline-flex items-center justify-center rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-700 dark:bg-orange-500/20 dark:text-orange-400">
                            {group.totalAmount}
                          </span>
                        </td>
                        <td className={dt.tdCenter}>
                          <Badge variant="light" color={badge.color} size="sm">
                            {group.statusName}
                          </Badge>
                        </td>
                        <td className={dt.td}>
                          <div className="flex items-center justify-center">
                            <button
                              title="แก้ไขรายการเบิก"
                              onClick={() => handleEdit(group)}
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
                          </div>
                        </td>
                      </tr>

                      {/* Expand rows */}
                      {isExpanded && (
                        <tr>
                          <td
                            colSpan={7}
                            className="bg-gray-50/50 p-4 dark:bg-white/[0.01]"
                          >
                            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-gray-100 dark:bg-gray-800">
                                  <tr>
                                    <th className="px-4 py-2 text-center font-bold text-gray-600 dark:text-gray-300">
                                      ลำดับ
                                    </th>
                                    <th className="px-4 py-2 font-bold text-gray-600 dark:text-gray-300">
                                      รหัสวัตถุดิบ
                                    </th>
                                    <th className="px-4 py-2 font-bold text-gray-600 dark:text-gray-300">
                                      Lot No.
                                    </th>
                                    <th className="px-4 py-2 text-center font-bold text-gray-600 dark:text-gray-300">
                                      วันที่ผลิตวัตถุดิบ
                                    </th>
                                    <th className="px-4 py-2 text-center font-bold text-gray-600 dark:text-gray-300">
                                      จำนวน (ม้วน)
                                    </th>
                                    <th className="px-4 py-2 font-bold text-gray-600 dark:text-gray-300">
                                      หมายเหตุ
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                  {group.items.map((item) => (
                                    <tr
                                      key={item.id}
                                      className="hover:bg-gray-50 dark:hover:bg-gray-800/50"
                                    >
                                      <td className="px-4 py-2 text-center text-gray-500 dark:text-gray-400">
                                        {item.seq}
                                      </td>
                                      <td className="px-4 py-2 font-medium text-gray-700 dark:text-gray-200">
                                        {item.materialCode ?? "-"}
                                      </td>
                                      <td className="px-4 py-2 text-gray-600 dark:text-gray-400">
                                        {item.lotNo ?? "-"}
                                      </td>
                                      <td className="px-4 py-2 text-center text-gray-600 dark:text-gray-400">
                                        {item.productionDate ?? "-"}
                                      </td>
                                      <td className="px-4 py-2 text-center font-bold text-orange-600 dark:text-orange-400">
                                        {item.amount ?? 0}
                                      </td>
                                      <td className="px-4 py-2 text-gray-500 italic dark:text-gray-400">
                                        {item.remark ?? "-"}
                                      </td>
                                    </tr>
                                  ))}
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
