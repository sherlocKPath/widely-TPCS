"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation"; // 1. Import useRouter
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
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import { warehouseService } from "@/services/warehouseService";
import type {
  WarehouseDailySummaryItem,
  WarehouseFilterParams,
} from "@/types/warehouse";

const PAGE_SIZE = 10;

// Helper function to format date
const formatDate = (dateString: string) => {
  if (!dateString) return "-";
  try {
    const date = new Date(dateString);
    // Format: DD/MM/YYYY
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch (e) {
    return dateString;
  }
};

// ลบ Props Interface เดิมออก เพราะเราไม่ได้รับ callback แล้ว
// interface WarehouseInboundListProps {
//   onNavigateToDetail: (date: string) => void;
// }

export default function WarehouseContent() {
  const router = useRouter(); // 2. Initialize router

  const [summaryData, setSummaryData] = useState<WarehouseDailySummaryItem[]>(
    [],
  );
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");

  const fetchSummary = useCallback(async (page: number) => {
    try {
      setIsLoading(true);
      setError(null);

      const params: WarehouseFilterParams = {
        page: page,
        pageSize: PAGE_SIZE,
      };

      const res = await warehouseService.getDailyInboundSummary(params);

      if (res.data.success && res.data.data) {
        setSummaryData(res.data.data.items);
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
    fetchSummary(currentPage);
  }, [fetchSummary, currentPage]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDate) {
      // 3. ใช้ router.push นำทางไปหน้า Detail โดยใช้วันที่ที่เลือก
      // ต้อง encodeURIComponent เผื่อ format วันที่มีปัญหาใน URL
      router.push(`/warehouse/${encodeURIComponent(selectedDate)}`);
      setShowCreateModal(false);
    }
  };

  const handleViewDetail = (date: string) => {
    // 4. ใช้ router.push นำทางไปหน้า Detail โดยใช้วันที่จากตาราง
    // แปลงวันที่ให้เป็น Format ที่ URL รองรับง่ายๆ เช่น YYYY-MM-DD
    // แต่ถ้า date มาจาก Backend เป็น ISO string (2025-08-16T00:00:00) ก็ใช้ได้เลย (ตัดเวลาออกก่อนถ้าจำเป็น)
    const dateOnly = date.split("T")[0];
    router.push(`/warehouse/${encodeURIComponent(dateOnly)}`);
  };

  const indexOfFirst = (currentPage - 1) * PAGE_SIZE;
  const indexOfLast = Math.min(indexOfFirst + PAGE_SIZE, totalCount);

  return (
    <div className="space-y-4">
      {/* 1. Header Section */}
      <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
        <div className="flex items-center space-x-3">
          <span className="text-indigo-600">
            <Database size={24} />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-slate-700 dark:text-white/90">
              รายการส่งสินค้าเข้าคลัง
            </h1>
          </div>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className={`${btn.base} ${btn.md} ${btn.primary} uppercase`}
        >
          <Plus size={18} />
          <span>ส่งสินค้าเข้าคลัง</span>
        </button>
      </div>

      {/* 2. Summary Table Section */}
      <div className={dt.wrapper}>
        <div className={dt.scrollArea}>
          <table className={dt.table}>
            <thead className={dt.thead}>
              <tr>
                <th className={dt.th}>วันที่ส่งเข้าคลัง</th>
                <th className={dt.thCenter}>จำนวนตามรหัสสินค้า</th>
                <th className={dt.thCenter}>จำนวนตาม Job No.</th>
                <th className={`${dt.thCenter} text-indigo-600`}>
                  รวมยอด (กล่อง)
                </th>
                <th className={`${dt.thCenter} text-blue-600`}>รวมจำนวนชิ้น</th>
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
                  <tr key={idx} className={dt.tr}>
                    <td className={dt.td}>
                      <div className="flex items-center space-x-3 text-slate-700">
                        <div className="rounded-lg bg-slate-100 p-2 text-slate-400 transition-colors group-hover:text-blue-600">
                          <Calendar size={16} />
                        </div>
                        {/* Format Date Here */}
                        <span className="font-bold">
                          {formatDate(item.date)}
                        </span>
                      </div>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="font-semibold text-slate-600">
                        {item.productCount} รายการ
                      </span>
                    </td>
                    <td className={`${dt.tdCenter} font-bold text-blue-600`}>
                      {item.jobCount} Jobs
                    </td>
                    <td
                      className={`${dt.tdCenter} text-lg font-black text-indigo-700`}
                    >
                      {item.totalBoxes.toLocaleString()}
                    </td>
                    <td
                      className={`${dt.tdCenter} text-lg font-black text-blue-700`}
                    >
                      {item.totalPcs.toLocaleString()}
                    </td>
                    <td className={dt.td}>
                      <div className="flex items-center justify-center space-x-2">
                        {/* ปุ่มแว่นขยาย - เรียก handleViewDetail */}
                        <button
                          onClick={() => handleViewDetail(item.date)}
                          className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-500 transition-all hover:bg-slate-600 hover:text-white active:scale-90"
                          title="View Detail"
                        >
                          <Search size={14} />
                        </button>
                        <button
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

        {/* 3. Pagination (Updated Style) */}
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

              {/* Page Numbers */}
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
        <div className="bg-brand-500 flex items-center justify-between border-b border-slate-100 p-6 text-white">
          <h3 className="text-xl font-black tracking-tight uppercase">
            วันที่ส่งเข้าคลัง
          </h3>
          <button
            onClick={() => setShowCreateModal(false)}
            className="hover:menu-dropdown-badge-active rounded-full p-2 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleCreate} className="space-y-6 p-8">
          <div className={form.field}>
            <label className={form.label}>เลือกวันที่ (Date Selection)</label>
            <input
              required
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className={`${form.input} text-center text-lg`}
            />
          </div>

          <div className="flex space-x-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className={`${btn.base} ${btn.lg} ${btn.secondary} flex-1 uppercase`}
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className={`${btn.base} ${btn.lg} ${btn.primary} flex-1 uppercase`}
            >
              <span>สร้าง</span> <ArrowRight size={18} />
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
