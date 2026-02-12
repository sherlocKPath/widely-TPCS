"use client";

import React, { useState, useMemo, useEffect } from "react";
import Badge from "@/components/ui/badge/Badge";
import { masterService } from "@/services/masterService";
import type { JobStatusOption } from "@/types/master";

type JobStatus = "กำลังผลิต" | "รอเบิกวัตถุดิบ" | "เบิกวัตถุดิบ";

type JobOrder = {
  id: string;
  product: string;
  code: string;
  qty: number;
  date: string;
  status: JobStatus;
};

const MOCK_JOBS: JobOrder[] = [
  {
    id: "J104/0868",
    product: "TB-0000PL17-00",
    code: "PL17",
    qty: 50000,
    date: "14-08-2025",
    status: "กำลังผลิต",
  },
  {
    id: "J105/0868",
    product: "TB-0000PL18-00",
    code: "PL18",
    qty: 25000,
    date: "15-08-2025",
    status: "รอเบิกวัตถุดิบ",
  },
  {
    id: "J106/0868",
    product: "TB-0000PL19-00",
    code: "PL19",
    qty: 100000,
    date: "16-08-2025",
    status: "กำลังผลิต",
  },
  {
    id: "J107/0868",
    product: "TB-0000PL20-00",
    code: "PL20",
    qty: 30000,
    date: "17-08-2025",
    status: "เบิกวัตถุดิบ",
  },
  {
    id: "J108/0868",
    product: "TB-0000PL21-00",
    code: "PL21",
    qty: 15000,
    date: "18-08-2025",
    status: "รอเบิกวัตถุดิบ",
  },
  {
    id: "J109/0868",
    product: "TB-0000PL22-00",
    code: "PL22",
    qty: 45000,
    date: "19-08-2025",
    status: "กำลังผลิต",
  },
  {
    id: "J110/0868",
    product: "TB-0000PL23-00",
    code: "PL23",
    qty: 80000,
    date: "20-08-2025",
    status: "กำลังผลิต",
  },
  {
    id: "J111/0868",
    product: "TB-0000PL24-00",
    code: "PL24",
    qty: 200000,
    date: "21-08-2025",
    status: "รอเบิกวัตถุดิบ",
  },
  {
    id: "J112/0868",
    product: "TB-0000PL25-00",
    code: "PL25",
    qty: 300000,
    date: "22-08-2025",
    status: "เบิกวัตถุดิบ",
  },
  {
    id: "J113/0868",
    product: "TB-0000PL26-00",
    code: "PL26",
    qty: 12000,
    date: "23-08-2025",
    status: "กำลังผลิต",
  },
  {
    id: "J114/0868",
    product: "TB-0000PL27-00",
    code: "PL27",
    qty: 5000,
    date: "24-08-2025",
    status: "รอเบิกวัตถุดิบ",
  },
  {
    id: "J115/0868",
    product: "TB-0000PL28-00",
    code: "PL28",
    qty: 40000,
    date: "25-08-2025",
    status: "กำลังผลิต",
  },
];

const ITEMS_PER_PAGE = 7;

const STATUS_BADGE: Record<
  JobStatus,
  { color: "warning" | "success" | "info"; label: string }
> = {
  กำลังผลิต: { color: "warning", label: "กำลังผลิต" },
  รอเบิกวัตถุดิบ: { color: "success", label: "รอเบิกวัตถุดิบ" },
  เบิกวัตถุดิบ: { color: "info", label: "เบิกวัตถุดิบ" },
};

const EMPTY_SEARCH = {
  jobNo: "",
  productCode: "",
  startDate: "",
  endDate: "",
  status: "",
};

export default function JobOrdersContent() {
  const [jobs] = useState<JobOrder[]>(MOCK_JOBS);
  const [jobStatuses, setJobStatuses] = useState<JobStatusOption[]>([]);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [tempSearch, setTempSearch] = useState(EMPTY_SEARCH);
  const [searchParams, setSearchParams] = useState(EMPTY_SEARCH);
  const [currentPage, setCurrentPage] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);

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
    return () => {
      ignore = true;
    };
  }, []);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setTempSearch((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams(tempSearch);
    setCurrentPage(1);
    setIsSearchExpanded(false);
  };

  const handleClearSearch = () => {
    setTempSearch(EMPTY_SEARCH);
    setSearchParams(EMPTY_SEARCH);
    setCurrentPage(1);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setCurrentPage(1);
      setIsRefreshing(false);
    }, 800);
  };

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const matchJob = job.id
        .toLowerCase()
        .includes(searchParams.jobNo.toLowerCase());
      const matchProduct = job.product
        .toLowerCase()
        .includes(searchParams.productCode.toLowerCase());
      const matchStatus =
        searchParams.status === "" || job.status === searchParams.status;
      return matchJob && matchProduct && matchStatus;
    });
  }, [jobs, searchParams]);

  const totalItems = filteredJobs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const indexOfFirst = (currentPage - 1) * ITEMS_PER_PAGE;
  const indexOfLast = indexOfFirst + ITEMS_PER_PAGE;
  const currentJobs = filteredJobs.slice(indexOfFirst, indexOfLast);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">
          รายการสั่งผลิต (Job Order)
        </h2>
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600 shadow-sm transition hover:bg-gray-50 active:scale-95 disabled:opacity-50 dark:border-gray-700 dark:bg-white/5 dark:text-gray-300 dark:hover:bg-white/8"
        >
          <svg
            className={`h-4 w-4 ${isRefreshing ? "text-brand-500 animate-spin" : ""}`}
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
          <span>{isRefreshing ? "กำลังโหลด..." : "รีเฟรชข้อมูล"}</span>
        </button>
      </div>

      {/* Search + Table container */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        {/* Expandable Search Bar */}
        <div
          onClick={() => setIsSearchExpanded((v) => !v)}
          className="flex cursor-pointer items-center justify-between border-b border-gray-200 bg-gray-50 px-5 py-3 transition hover:bg-gray-100 dark:border-gray-800 dark:bg-white/2 dark:hover:bg-white/5"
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
          <form
            onSubmit={handleSearchSubmit}
            className="border-b border-gray-200 px-6 py-5 dark:border-gray-800"
          >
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
                  สถานะ Job Order
                </label>
                <select
                  name="status"
                  value={tempSearch.status}
                  onChange={handleInputChange}
                  className="focus:border-brand-500 w-full cursor-pointer rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 transition outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  <option value="">ทั้งหมด</option>
                  {jobStatuses.map((s) => (
                    <option key={s.statusCode} value={s.statusName}>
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
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/2">
              <tr>
                <th className="w-36 px-5 py-3.5 text-center text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  Job No.
                </th>
                <th className="px-5 py-3.5 text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  รายละเอียดสินค้า
                </th>
                <th className="w-40 px-5 py-3.5 text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  จำนวนสั่งผลิต
                </th>
                <th className="w-40 px-5 py-3.5 text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  วันที่สั่งผลิต
                </th>
                <th className="w-36 px-5 py-3.5 text-center text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  สถานะ
                </th>
                <th className="w-20 px-5 py-3.5 text-center text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  Tool
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {currentJobs.length > 0 ? (
                currentJobs.map((job) => {
                  const badge = STATUS_BADGE[job.status];
                  const canCreateMaterial =
                    job.status === "รอเบิกวัตถุดิบ" ||
                    job.status === "เบิกวัตถุดิบ";
                  return (
                    <tr
                      key={job.id}
                      className="transition hover:bg-blue-50/30 dark:hover:bg-white/2"
                    >
                      <td className="px-5 py-4 text-center">
                        <span className="text-brand-600 dark:text-brand-400 font-bold">
                          {job.id}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-semibold text-gray-800 dark:text-white/90">
                          {job.product}
                        </div>
                        <div className="text-[11px] text-gray-400 italic dark:text-gray-500">
                          รหัสย่อ : {job.code}
                        </div>
                      </td>
                      <td className="px-5 py-4 font-medium text-gray-700 dark:text-gray-300">
                        {job.qty.toLocaleString()} ชิ้น
                      </td>
                      <td className="px-5 py-4 text-gray-600 dark:text-gray-400">
                        {job.date}
                      </td>
                      <td className="px-5 py-4 text-center">
                        <Badge variant="light" color={badge.color} size="sm">
                          {badge.label}
                        </Badge>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center">
                          {canCreateMaterial && (
                            <button
                              title="สร้างใบเบิกวัตถุดิบ"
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
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-gray-400 italic dark:text-gray-600"
                  >
                    ไม่พบข้อมูลที่ค้นหา...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalItems > 0 && (
          <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-6 py-3 dark:border-gray-800 dark:bg-white/2">
            <span className="text-[11px] font-bold tracking-widest text-gray-400 uppercase dark:text-gray-600">
              Showing {indexOfFirst + 1}–{Math.min(indexOfLast, totalItems)} of{" "}
              {totalItems} entries
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="rounded border border-gray-300 bg-white p-1.5 text-gray-600 shadow-sm transition hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400"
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
                    onClick={() => setCurrentPage(page)}
                    className={`h-8 w-8 rounded text-xs font-bold transition ${
                      currentPage === page
                        ? "bg-brand-500 text-white shadow-md"
                        : "text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700"
                    }`}
                  >
                    {page}
                  </button>
                ),
              )}
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(p + 1, totalPages))
                }
                disabled={currentPage === totalPages}
                className="rounded border border-gray-300 bg-white p-1.5 text-gray-600 shadow-sm transition hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400"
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
