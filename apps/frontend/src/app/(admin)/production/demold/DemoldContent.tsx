"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { demoldService } from "@/services/demoldService";
import { dt } from "@/styles/dataTable";
import { Modal } from "@/components/ui/modal";
import type { DemoldListDto, DemoldFilterParams } from "@/types/demold";

const PAGE_SIZE = 10;

const EMPTY_SEARCH = {
  jobNo: "",
  productCode: "",
  startDate: "",
  endDate: "",
};

const EMPTY_CREATE_FORM = {
  demoldDate: "",
  startTime: "",
  endTime: "",
};

export default function DemoldContent() {
  const router = useRouter();
  const [records, setRecords] = useState<DemoldListDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [tempSearch, setTempSearch] = useState(EMPTY_SEARCH);
  const [activeSearch, setActiveSearch] = useState(EMPTY_SEARCH);
  const [currentPage, setCurrentPage] = useState(1);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);

  const fetchList = useCallback(async (filters: typeof EMPTY_SEARCH, page: number) => {
    try {
      setIsLoading(true);
      setError(null);

      const params: DemoldFilterParams = {
        page,
        pageSize: PAGE_SIZE,
      };
      if (filters.jobNo.trim()) params.jobNo = filters.jobNo.trim();
      if (filters.productCode.trim()) params.productCode = filters.productCode.trim();
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const res = await demoldService.getList(params);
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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchList(activeSearch, page);
  };

  const handleCreateFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setCreateForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.demoldDate || !createForm.startTime || !createForm.endTime) return;

    try {
      setIsCreating(true);
      const res = await demoldService.create(createForm);
      if (res.data.success && res.data.data) {
        const { id } = res.data.data;
        router.push(`/production/demold/${id}`);
      }
    } catch {
      setError("เกิดข้อผิดพลาดในการสร้างบันทึก");
    } finally {
      setIsCreating(false);
    }
  };

  const handleOpenCreateModal = () => {
    setCreateForm(EMPTY_CREATE_FORM);
    setShowCreateModal(true);
  };

  const indexOfFirst = (currentPage - 1) * PAGE_SIZE;
  const indexOfLast = Math.min(indexOfFirst + PAGE_SIZE, totalCount);

  return (
    <div className="space-y-4 p-4 md:p-6 ">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">
          รายการบันทึกการแกะสินค้า (Demold)
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push(`/production/demold/test-${Date.now()}`)}
            className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-700 shadow-sm transition hover:bg-amber-100 active:scale-95 dark:border-amber-700 dark:bg-amber-900/20 dark:text-amber-400"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <span>Test → Detail</span>
          </button>
          <button
            onClick={handleOpenCreateModal}
            className="bg-brand-500 hover:bg-brand-600 flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-md transition active:scale-95"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            <span>เพิ่มบันทึกการแกะ</span>
          </button>
        </div>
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
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">วันที่แกะสินค้า (จาก - ถึง)</label>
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
                <th className={`${dt.thCenter} w-32`}>วันที่แกะ</th>
                <th className={`${dt.thCenter} w-24`}>เวลาเริ่ม</th>
                <th className={`${dt.thCenter} w-24`}>เวลาสิ้นสุด</th>
                <th className={dt.th}>Job No. / สินค้า</th>
                <th className={`${dt.thCenter} w-24`}>รายการ</th>
                <th className={`${dt.thCenter} w-24`}>พนักงาน</th>
                <th className={`${dt.thCenter} w-28`}>จำนวนรวม</th>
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
                    <td className={dt.tdCenter}>
                      <span className="font-bold text-gray-700 dark:text-gray-300">
                        {new Date(rec.demoldDate + "T00:00:00").toLocaleDateString("th-TH")}
                      </span>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="text-sm text-gray-600 dark:text-gray-400">{rec.startTime?.slice(0, 5)}</span>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="text-sm text-gray-600 dark:text-gray-400">{rec.endTime?.slice(0, 5)}</span>
                    </td>
                    <td className={dt.td}>
                      <div className="space-y-1">
                        {rec.items.map((item) => (
                          <div key={item.id} className="flex items-center gap-2 text-xs">
                            <span className="rounded border border-blue-100 bg-blue-50 px-1.5 py-0.5 font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                              {item.jobNo}
                            </span>
                            <span className="text-gray-600 dark:text-gray-400">
                              {item.productShortName ?? item.productCode}
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="font-bold text-gray-700 dark:text-gray-300">{rec.itemCount}</span>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="font-bold text-gray-700 dark:text-gray-300">{rec.staffCount}</span>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="font-black text-emerald-700 dark:text-emerald-400">
                        {rec.totalQty.toLocaleString()}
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
                          onClick={() => router.push(`/production/demold/${rec.id}`)}
                          title="ดูรายละเอียด"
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
                <tr><td colSpan={9} className={dt.empty}>ไม่พบข้อมูลที่ค้นหา...</td></tr>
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

      {/* Create Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} className="max-w-md">
        <div className="bg-brand-600 p-6 text-white">
          <div className="flex items-center gap-3">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            <h3 className="text-lg font-bold">เพิ่มบันทึกการแกะสินค้า</h3>
          </div>
        </div>
        <form onSubmit={handleCreate} className="space-y-5 p-6">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              วันที่แกะสินค้า *
            </label>
            <input
              type="date"
              name="demoldDate"
              value={createForm.demoldDate}
              onChange={handleCreateFormChange}
              required
              className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                เวลาเริ่มต้น *
              </label>
              <input
                type="time"
                name="startTime"
                value={createForm.startTime}
                onChange={handleCreateFormChange}
                required
                className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                เวลาสิ้นสุด *
              </label>
              <input
                type="time"
                name="endTime"
                value={createForm.endTime}
                onChange={handleCreateFormChange}
                required
                className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-bold text-gray-600 transition hover:bg-gray-50 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="bg-brand-500 hover:bg-brand-600 flex-1 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md transition active:scale-95 disabled:opacity-50"
            >
              {isCreating ? "กำลังสร้าง..." : "ยืนยันสร้าง"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
