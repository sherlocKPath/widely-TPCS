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
import { toast } from "sonner";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import { warehouseService } from "@/services/warehouseService";
import type {
  WarehouseDailySummaryItem,
  WarehouseFilterParams,
} from "@/types/warehouse";

const PAGE_SIZE = 10;
const EMPTY_SEARCH = {
  jobNo: "",
  productCode: "",
  startDate: "",
  endDate: "",
};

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

interface WarehouseInboundListProps {
  onNavigateToDetail: (id: string) => void;
}

export default function WarehouseContent() {
  const router = useRouter();

  const [summaryData, setSummaryData] = useState<WarehouseDailySummaryItem[]>(
    [],
  );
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
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<WarehouseDailySummaryItem | null>(null);

  const fetchSummary = useCallback(
    async (filters: typeof EMPTY_SEARCH, page: number) => {
      try {
        setIsLoading(true);
        setError(null);

        const params: WarehouseFilterParams = {
          page: page,
          pageSize: PAGE_SIZE,
          // Map filters to params
          ...(filters.startDate && { startDate: filters.startDate }),
          ...(filters.endDate && { endDate: filters.endDate }),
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
    },
    [],
  );

  useEffect(() => {
    fetchSummary(searchParams, currentPage);
  }, [fetchSummary, currentPage, searchParams]);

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

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDate) {
      // 1. Validate: ตรวจสอบว่ามีวันที่นี้อยู่ใน summaryData แล้วหรือยัง (เช็คที่ Client-side เบื้องต้น)
      const isDuplicateDate = summaryData.some(
        (item) => item.date.split("T")[0] === selectedDate,
      );

      if (isDuplicateDate) {
        toast.error("มีรายการของวันนี้อยู่แล้ว กรุณาเลือกวันที่อื่น หรือไปแก้ไขรายการเดิม");
        return;
      }

      try {
        setIsLoading(true); // แสดงสถานะกำลังโหลด
        // เรียก API เพื่อสร้างใบรับของว่างๆ
        const res = await warehouseService.createEmptyInbound(selectedDate);
        
        if (res.data.success && res.data.data) {
          toast.success("สร้างรายการสำเร็จ");
          const newId = res.data.data; // ID ใหม่ที่ได้จาก Backend
          router.push(`/warehouse/${newId}`); // ส่งต่อไปยังหน้ารายละเอียดด้วย ID ใหม่
        } else {
          toast.error(`ไม่สามารถสร้างรายการได้: ${res.data.message}`);
        }
      } catch (error) {
        console.error("Failed to create inbound receipt:", error);
        toast.error("เกิดข้อผิดพลาดในการสร้างรายการ");
      } finally {
        setShowCreateModal(false);
        setIsLoading(false);
      }
    }
  };

  const handleEditClick = (item: WarehouseDailySummaryItem) => {
    // ใช้ ID ที่ส่งมาจาก Backend (ซึ่งควรเป็น ID ของ GoodsReceipt ตัวแทน)
    // ถ้ายังไม่มี field id ใน Interface ให้ไปเติมใน types/warehouse.ts
    // สมมติว่า Backend ส่ง field id มาให้แล้ว
    const idToUse = (item as any).id || item.date;
    const finalId = idToUse.includes("T") ? idToUse.split("T")[0] : idToUse;
    router.push(`/warehouse/${encodeURIComponent(finalId)}`);
  };

  const handleDeleteClick = (item: WarehouseDailySummaryItem) => {
    setItemToDelete(item);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      setIsLoading(true);
      const idToUse = (itemToDelete as any).id || itemToDelete.date;
      const finalId = idToUse.includes("T") ? idToUse.split("T")[0] : idToUse;
      
      const res = await warehouseService.deleteInbound(finalId);
      
      if (res.data.success) {
        // Refresh data
        await fetchSummary(searchParams, currentPage);
        toast.success("ลบข้อมูลสำเร็จ");
      } else {
        toast.error(`เกิดข้อผิดพลาด: ${res.data.message}`);
      }
    } catch (err) {
      console.error("Failed to delete inbound:", err);
      toast.error("เกิดข้อผิดพลาดในการลบข้อมูล");
    } finally {
      setIsLoading(false);
      setShowDeleteModal(false);
      setItemToDelete(null);
    }
  };

  const indexOfFirst = (currentPage - 1) * PAGE_SIZE;
  const indexOfLast = Math.min(indexOfFirst + PAGE_SIZE, totalCount);

  return (
    <div className="space-y-4 p-4 md:p-6">
      {/* 1. Header Section */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Database className="h-6 w-6 text-gray-500 dark:text-gray-400" />
          <h2 className="text-xl font-semibold text-gray-700 dark:text-white/90">
            รายการส่งสินค้าเข้าคลัง
          </h2>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className={`${btn.base} ${btn.md} ${btn.primary}`}
        >
          <Plus size={16} />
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
              <tr>
                <th className={dt.th}>วันที่ส่งเข้าคลัง</th>
                <th className={dt.thCenter}>จำนวนตามรหัสสินค้า</th>
                <th className={dt.thCenter}>จำนวนตาม Job No.</th>
                <th className={`${dt.thCenter} text-indigo-700`}>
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
                      <span className="font-bold text-blue-600">
                        {item.jobCount} Jobs
                      </span>
                    </td>
                    {/* ยอดรวมกล่อง จาก item.totalBoxes */}
                    <td className={`${dt.tdCenter} font-black text-indigo-700`}>
                      <span className="px-6 py-4 text-center font-black text-indigo-700">
                        {item.totalBoxes.toLocaleString()}
                      </span>
                    </td>
                    {/* ยอดรวมชิ้น จาก item.totalPcs */}
                    <td className={`${dt.tdCenter} font-black text-indigo-700`}>
                      <span className="px-6 py-4 text-center font-black text-indigo-700">
                        {item.totalPcs.toLocaleString()}
                      </span>
                    </td>
                    <td className={dt.td}>
                      <div className="flex items-center justify-center space-x-2">
                        {/* ปุ่ม Edit - ทำหน้าที่เป็น View Detail */}
                        <button
                          onClick={() => handleEditClick(item)}
                          className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90"
                          title="View Details"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(item)}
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
        className="max-w-md overflow-hidden p-0"
      >
        {/* Modal Header */}
        <div className="bg-brand-500 flex items-center justify-between border-b border-slate-100 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Plus size={24} />
            <h3 className="text-lg font-black tracking-tight uppercase">
              สร้างใบรับสินค้าใหม่
            </h3>
          </div>
          <button
            onClick={() => setShowCreateModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/10"
          >
            <X size={24} />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleCreate} className="flex flex-col">
          <div className="space-y-6 p-8">
            <div className={form.field}>
              <label className={form.label}>เลือกวันที่ (Date Selection)</label>
              <input
                required
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className={`${form.input} text-center font-bold text-slate-700 w-full`}
              />
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex justify-end space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className={`${btn.base} ${btn.md} ${btn.secondary} tracking-widest uppercase`}
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className={`${btn.base} ${btn.md} ${btn.primary} px-8 uppercase`}
            >
              <Plus size={18} />
              <span>สร้างรายการ</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* --- MODAL: ยืนยันการลบข้อมูล --- */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        showCloseButton={false}
        className="max-w-md"
      >
        <div className="p-8 pb-4 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 mb-4">
            <Trash2 className="h-8 w-8 text-red-600" />
          </div>
          <h3 className="text-xl font-black tracking-tight text-slate-800 mb-2">
            ยืนยันการลบข้อมูล
          </h3>
          <p className="text-sm text-slate-500">
            คุณต้องการลบข้อมูลการรับเข้าของวันที่{" "}
            <span className="font-bold text-red-600">
              {itemToDelete ? formatDate(itemToDelete.date) : ""}
            </span>{" "}
            ใช่หรือไม่? ข้อมูลนี้จะไม่สามารถกู้คืนได้
          </p>
        </div>

        <div className="flex space-x-3 p-8 pt-4">
          <button
            onClick={() => setShowDeleteModal(false)}
            className={`${btn.ghost} flex-1 rounded-2xl py-4 font-black tracking-widest uppercase text-slate-500`}
            disabled={isLoading}
          >
            ยกเลิก
          </button>
          <button
            onClick={confirmDelete}
            disabled={isLoading}
            className={`${btn.base} flex-1 rounded-2xl py-4 font-black uppercase text-white shadow-xl shadow-red-100 bg-red-500 hover:bg-red-600`}
          >
            <span>{isLoading ? "กำลังลบ..." : "ลบข้อมูล"}</span>
          </button>
        </div>
      </Modal>
    </div>
  );
}
