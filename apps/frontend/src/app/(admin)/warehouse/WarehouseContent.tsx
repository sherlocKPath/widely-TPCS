"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Trash2,
  X,
  Database,
  ArrowRight,
  ChevronDown,
  RotateCcw,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import { warehouseService } from "@/services/warehouseService";
// Update interface locally if not updated in types file yet
interface WarehouseDailySummaryItem {
  id: string; // Add ID field
  date: string;
  productCount: number;
  jobCount: number;
  totalBoxes: number;
  totalPcs: number;
}
import type { WarehouseFilterParams } from "@/types/warehouse";

const PAGE_SIZE = 10;

// Helper function to format date
const formatDate = (dateString: string) => {
  if (!dateString) return "-";
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch (e) {
    return dateString;
  }
};

const EMPTY_SEARCH = {
  startDate: "",
  endDate: "",
};

export default function WarehouseContent() {
  const router = useRouter();

  const [summaryData, setSummaryData] = useState<WarehouseDailySummaryItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search State
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [tempSearch, setTempSearch] = useState(EMPTY_SEARCH);
  const [searchParams, setSearchParams] = useState(EMPTY_SEARCH);

  // Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");

  const fetchSummary = useCallback(async (filters: typeof EMPTY_SEARCH, page: number) => {
    try {
      setIsLoading(true);
      setError(null);

      const params: WarehouseFilterParams = {
        page: page,
        pageSize: PAGE_SIZE,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
      };

      const res = await warehouseService.getDailyInboundSummary(params);

      if (res.data.success && res.data.data) {
        // Casting to ensure type compatibility if backend response structure differs slightly
        setSummaryData(res.data.data.items as unknown as WarehouseDailySummaryItem[]);
        setTotalCount(res.data.data.totalCount);
        setTotalPages(res.data.data.totalPages);
      } else {
        setSummaryData([]);
        setTotalCount(0);
        setTotalPages(1);
      }
    } catch (err) {
      console.error("Failed to fetch warehouse summary:", err);
      setError("เกิดข้อผิดพลาดในการโหลดข้อมูล");
      setSummaryData([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary(searchParams, currentPage);
  }, [fetchSummary, currentPage, searchParams]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    // For creating new, we might navigate to a 'new' route or handle it differently
    // Since we select date here, maybe pass date as query param to a create page?
    // For now, let's assume we go to a detail page with the date (or handle differently)
    if (selectedDate) {
      // Example: Go to detail page with date (Backend should handle creating ID if needed or frontend generates temp ID)
      // Or if you want to create ID first, call API here.
      // Assuming we navigate to a "create new for date" page:
      router.push(`/warehouse/create?date=${encodeURIComponent(selectedDate)}`);
      setShowCreateModal(false);
    }
  };

  // Navigate using ID
  const handleEditClick = (id: string) => {
    router.push(`/warehouse/${id}`);
  };

  const indexOfFirst = (currentPage - 1) * PAGE_SIZE;
  const indexOfLast = Math.min(indexOfFirst + PAGE_SIZE, totalCount);

  return (
    <div className="min-h-screen bg-[#f8f9fa] max-w-7xl mx-auto">
    <div className="space-y-4 p-4 md:p-6">
      {/* 1. Header Section */}
      <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
        <div className="flex items-center space-x-3">
          <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-indigo-100">
            <Database size={20} />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-700 uppercase tracking-tight dark:text-white/90">
              รายการส่งสินค้าเข้าคลัง (All Inbound)
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
              Summary of Daily Warehouse Inbound Transactions
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 bg-[#004a99] hover:bg-[#003a7a] text-white px-6 py-3 rounded-2xl shadow-xl transition-all font-black text-sm active:scale-95 border-b-4 border-blue-900 uppercase"
        >
          <Plus size={18} />
          <span>ส่งสินค้าเข้าคลัง</span>
        </button>
      </div>

      {/* 2. Search + Table Section */}
      <div className={dt.wrapper}>

        {/* Expandable Search Bar */}
        <div
          onClick={() => setIsSearchExpanded((v) => !v)}
          className={dt.searchBar}
        >
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
            <Search size={16} className="text-brand-500" />
            <span className="text-sm font-bold">ค้นหา</span>
          </div>
          <ChevronDown
            className={`h-4 w-4 text-gray-500 transition-transform ${isSearchExpanded ? "rotate-180" : ""}`}
          />
        </div>

        {isSearchExpanded && (
          <form onSubmit={handleSearchSubmit} className={dt.searchForm}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className={form.field}>
                <label className={form.label}>
                  วันที่ส่งเข้าคลัง (จาก – ถึง)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    name="startDate"
                    value={tempSearch.startDate}
                    onChange={handleInputChange}
                    type="date"
                    className={form.input}
                  />
                  <span className="text-xs text-gray-400">–</span>
                  <input
                    name="endDate"
                    value={tempSearch.endDate}
                    onChange={handleInputChange}
                    type="date"
                    className={form.input}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={handleClearSearch}
                className={`${btn.base} ${btn.md} ${btn.secondary}`}
              >
                <RotateCcw size={16} />
                ล้างค่า
              </button>
              <button
                type="submit"
                className={`${btn.base} ${btn.md} ${btn.primary}`}
              >
                <Search size={16} />
                ค้นหา
              </button>
            </div>
          </form>
        )}

        <div className={dt.scrollArea}>
          <table className={dt.table}>
            <thead className={dt.thead}>
              <tr className="divide-x divide-slate-200">
                <th className={dt.th}>วันที่ส่งเข้าคลัง</th>
                <th className={dt.thCenter}>จำนวนตามรหัสสินค้า</th>
                <th className={dt.thCenter}>จำนวนตาม Job No.</th>
                <th className={`${dt.thCenter} text-indigo-700`}>
                  รวมยอด (กล่อง)
                </th>
                <th className={`${dt.thCenter} text-indigo-500`}>รวมจำนวนชิ้น</th>
                <th className={`${dt.thCenter} w-32`}>Tool</th>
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
                    <span className="text-red-500">{error}</span>
                  </td>
                </tr>
              ) : summaryData.length === 0 ? (
                <tr>
                  <td colSpan={6} className={dt.empty}>
                    ไม่พบข้อมูลรายการรับเข้า...
                  </td>
                </tr>
              ) : (
                summaryData.map((item, idx) => (
                  <tr key={idx} className={`${dt.tr} divide-x divide-slate-100`}>
                    <td className={dt.td}>
                      <div className="flex items-center space-x-3 text-slate-700">
                        <div className="rounded-lg bg-slate-100 p-2 text-slate-400 transition-colors group-hover:text-blue-600">
                          <Calendar size={16} />
                        </div>
                        <span className="font-bold">
                          {formatDate(item.date)}
                        </span>
                      </div>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="font-semibold text-slate-600">
                        {item.productCount}{" "}รายการ
                      </span>
                    </td>
                    <td className={`${dt.tdCenter} font-bold text-blue-600`}>
                      <span className=" font-bold text-blue-600">
                        {item.jobCount}{" "}Jobs
                      </span>
                    </td>
                    <td
                      className={`${dt.tdCenter} font-black text-indigo-700`}
                    >
                      <span className="px-6 py-4 text-center font-black text-indigo-700">
                        {item.totalBoxes.toLocaleString()}
                      </span>
                    </td>
                    <td
                      className={`${dt.tdCenter} font-black text-indigo-700`}
                    >
                      <span className="px-6 py-4 text-center font-black text-indigo-700">
                        {item.totalPcs.toLocaleString()}
                      </span>
                    </td>
                    <td className={dt.td}>
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => handleEditClick(item.id)}
                          className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-500 transition-all hover:bg-slate-600 hover:text-white active:scale-90"
                          title="View Details"
                        >
                          <Search size={14} />
                        </button>
                        <button
                          onClick={() => handleEditClick(item.id)}
                          className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90"
                          title="Edit"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 3. Pagination */}
        {totalCount > 0 && (
          <div className={dt.footer}>
            <div className={dt.footerText}>
              Showing {indexOfFirst + 1}–{indexOfLast} of {totalCount} entries
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => handlePageChange(Math.max(currentPage - 1, 1))}
                disabled={currentPage <= 1}
                className={dt.navBtn}
              >
                <ChevronLeft size={16} />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={
                      currentPage === page
                        ? "flex h-8 w-8 items-center justify-center rounded-lg bg-[#004a99] text-xs font-black text-white shadow-lg shadow-blue-200 transition-transform active:scale-95"
                        : dt.pageBtn
                    }
                  >
                    {page}
                  </button>
                ),
              )}

              <button
                onClick={() => handlePageChange(Math.min(currentPage + 1, totalPages))}
                disabled={currentPage >= totalPages}
                className={dt.navBtn}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* --- MODAL: เลือกวันที่เพื่อสร้างข้อมูลใหม่ --- */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        showCloseButton={false}
        className="max-w-md"
      >
        <div className="flex items-center justify-between p-8 pb-4">
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">
            วันที่ส่งเข้าคลัง
          </h3>
          <button
            onClick={() => setShowCreateModal(false)}
            className="text-slate-300 hover:text-slate-500 transition-colors p-2"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleCreate} className="p-8 pt-0 space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">
              เลือกวันที่ (Date Selection)
            </label>
            <input
              required
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-blue-700 outline-none focus:ring-2 focus:ring-blue-500 transition-all text-center text-lg"
            />
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="flex-1 py-4 font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 hover:bg-slate-50 rounded-2xl transition-all"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="flex-1 py-4 bg-[#004a99] text-white font-black rounded-2xl shadow-xl shadow-blue-100 flex items-center justify-center space-x-2 active:scale-95 transition-all border-b-4 border-blue-900 uppercase"
            >
              <span>สร้าง</span> <ArrowRight size={18} />
            </button>
          </div>
        </form>
      </Modal>
    </div>
    </div>
  );
}