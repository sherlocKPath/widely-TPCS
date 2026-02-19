"use client";

import React, { useState, useEffect, useCallback } from "react";
import { cuttingService } from "@/services/cuttingService";
import { dt } from "@/styles/dataTable";
import type { CuttingListDto, CuttingFilterParams } from "@/types/cutting";

const PAGE_SIZE = 10;

const EMPTY_SEARCH = {
  jobNo: "",
  productCode: "",
  machineCode: "",
  shift: "",
  startDate: "",
  endDate: "",
};

export default function CuttingContent() {
  const [records, setRecords] = useState<CuttingListDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [tempSearch, setTempSearch] = useState(EMPTY_SEARCH);
  const [activeSearch, setActiveSearch] = useState(EMPTY_SEARCH);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchList = useCallback(async (filters: typeof EMPTY_SEARCH, page: number) => {
    try {
      setIsLoading(true);
      setError(null);

      const params: CuttingFilterParams = {
        page,
        pageSize: PAGE_SIZE,
      };
      if (filters.jobNo.trim()) params.jobNo = filters.jobNo.trim();
      if (filters.productCode.trim()) params.productCode = filters.productCode.trim();
      if (filters.machineCode.trim()) params.machineCode = filters.machineCode.trim();
      if (filters.shift) params.shift = filters.shift;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const res = await cuttingService.getList(params);
      if (res.data.success && res.data.data) {
        const paginated = res.data.data;
        setRecords(paginated.items);
        setTotalCount(paginated.totalCount);
        setTotalPages(paginated.totalPages);
      } else {
        setRecords([]);
        setTotalCount(0);
        setTotalPages(1);
      }
    } catch {
      setError("เกิดข้อผิดพลาดในการโหลดข้อมูล");
      setRecords([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList(EMPTY_SEARCH, 1);
  }, [fetchList]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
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

  const indexOfFirst = (currentPage - 1) * PAGE_SIZE;
  const indexOfLast = Math.min(indexOfFirst + PAGE_SIZE, totalCount);

  return (
    <div className="space-y-4 p-4 md:p-6 ">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">
          รายการบันทึกการตัดสินค้า (Cutting)
        </h2>
        <button
          onClick={handleRefresh}
          disabled={isLoading}
          className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600 shadow-sm transition hover:bg-gray-50 active:scale-95 disabled:opacity-50 dark:border-gray-700 dark:bg-white/[0.05] dark:text-gray-300 dark:hover:bg-white/[0.08]"
        >
          <svg
            className={`h-4 w-4 ${isLoading ? "animate-spin text-brand-500" : ""}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span>{isLoading ? "กำลังโหลด..." : "รีเฟรชข้อมูล"}</span>
        </button>
      </div>

      <div className={dt.wrapper}>
        {/* Search Bar */}
        <div onClick={() => setIsSearchExpanded((v) => !v)} className={dt.searchBar}>
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
            <svg className="text-brand-500 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span className="text-sm font-bold">ค้นหา</span>
          </div>
          <svg
            className={`h-4 w-4 text-gray-500 transition-transform ${isSearchExpanded ? "rotate-180" : ""}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>

        {isSearchExpanded && (
          <form onSubmit={handleSearchSubmit} className={dt.searchForm}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[
                { name: "jobNo", label: "Job No.", placeholder: "ระบุเลขที่ Job" },
                { name: "productCode", label: "รหัสสินค้า", placeholder: "ระบุรหัสสินค้า" },
                { name: "machineCode", label: "รหัสเครื่องจักร", placeholder: "ระบุเครื่องจักร" },
              ].map((f) => (
                <div key={f.name} className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-600 dark:text-gray-400">{f.label}</label>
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
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">กะผลิต</label>
                <select
                  name="shift"
                  value={tempSearch.shift}
                  onChange={handleInputChange}
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 transition outline-none focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  <option value="">ทั้งหมด</option>
                  <option value="A">กะ A (เช้า)</option>
                  <option value="B">กะ B (ดึก)</option>
                </select>
              </div>
              <div className="space-y-1.5 md:col-span-2 lg:col-span-4">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">วันที่ผลิต (จาก - ถึง)</label>
                <div className="flex items-center gap-2">
                  <input name="startDate" value={tempSearch.startDate} onChange={handleInputChange} type="date"
                    className="focus:border-brand-500 w-full rounded-md border border-gray-300 bg-white px-2 py-2 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white" />
                  <span className="text-xs text-gray-400">-</span>
                  <input name="endDate" value={tempSearch.endDate} onChange={handleInputChange} type="date"
                    className="focus:border-brand-500 w-full rounded-md border border-gray-300 bg-white px-2 py-2 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white" />
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={handleClearSearch}
                className="flex items-center gap-1.5 rounded-lg bg-gray-100 px-5 py-2 text-sm font-bold text-gray-700 transition hover:bg-gray-200 active:scale-95 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                ล้างค่า
              </button>
              <button type="submit"
                className="bg-brand-500 hover:bg-brand-600 flex items-center gap-1.5 rounded-lg px-7 py-2 text-sm font-bold text-white shadow-md transition active:scale-95">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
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
                <th className={`${dt.th} w-28`}>Job No.</th>
                <th className={dt.th}>สินค้า / เครื่องจักร</th>
                <th className={`${dt.thCenter} w-28`}>วันที่ผลิต</th>
                <th className={`${dt.thCenter} w-36`}>เวลาดำเนินการ</th>
                <th className={`${dt.thCenter} w-20`}>กะ</th>
                <th className={`${dt.thCenter} w-28`}>ยอดรวม A</th>
                <th className={`${dt.thCenter} w-28`}>ยอดรวม B</th>
                <th className={dt.th}>ผู้บันทึก</th>
                <th className={`${dt.thCenter} w-20`}>Tool</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {isLoading ? (
                <tr><td colSpan={9} className={dt.empty}>กำลังโหลดข้อมูล...</td></tr>
              ) : error ? (
                <tr><td colSpan={9} className={dt.empty}><span className="text-error-500">{error}</span></td></tr>
              ) : records.length > 0 ? (
                records.map((rec) => (
                  <tr key={rec.id} className={dt.tr}>
                    <td className={dt.td}>
                      <span className="font-bold text-brand-600 dark:text-brand-400">{rec.jobNo}</span>
                    </td>
                    <td className={dt.td}>
                      <div className="font-semibold text-gray-800 dark:text-white/90">
                        {rec.productShortName ?? rec.productCode}
                      </div>
                      <div className="text-[10px] font-black uppercase tracking-tight text-indigo-500 dark:text-indigo-400">
                        {rec.machineCode}
                      </div>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="font-bold text-gray-700 dark:text-gray-300">
                        {new Date(rec.mfgDate + "T00:00:00").toLocaleDateString("th-TH")}
                      </span>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2 py-1 text-[11px] font-black text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                        <svg className="h-3 w-3 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {rec.startTime}-{rec.endTime} น.
                      </span>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className={`rounded-full border px-3 py-1 text-[10px] font-bold ${
                        rec.shift === "A"
                          ? "border-orange-200 bg-orange-50 text-orange-600 dark:border-orange-800 dark:bg-orange-900/30 dark:text-orange-400"
                          : "border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400"
                      }`}>
                        กะ {rec.shift}
                      </span>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="text-base font-black text-green-700 dark:text-green-400">
                        {rec.totalA.toLocaleString()}
                      </span>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="text-base font-black text-orange-700 dark:text-orange-400">
                        {rec.totalB.toLocaleString()}
                      </span>
                    </td>
                    <td className={dt.td}>
                      <div className="text-xs font-bold text-gray-700 dark:text-gray-300">{rec.createdBy}</div>
                      {rec.updatedBy && (
                        <div className="text-[10px] italic text-gray-400">Upd: {rec.updatedBy}</div>
                      )}
                    </td>
                    <td className={dt.td}>
                      <div className="flex items-center justify-center gap-1">
                        <button
                          title="แก้ไข"
                          className="flex items-center justify-center rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-600 shadow-sm transition hover:border-blue-600 hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={9} className={dt.empty}>ไม่พบข้อมูลการตัดสินค้า...</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalCount > 0 && (
          <div className={dt.footer}>
            <span className={dt.footerText}>
              Showing {indexOfFirst + 1}-{indexOfLast} of {totalCount} entries
            </span>
            <div className="flex items-center gap-1">
              <button onClick={() => handlePageChange(Math.max(currentPage - 1, 1))} disabled={currentPage === 1} className={dt.navBtn}>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button key={page} onClick={() => handlePageChange(page)}
                  className={currentPage === page ? dt.pageBtnActive : dt.pageBtn}>
                  {page}
                </button>
              ))}
              <button onClick={() => handlePageChange(Math.min(currentPage + 1, totalPages))} disabled={currentPage === totalPages} className={dt.navBtn}>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
