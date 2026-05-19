"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Plus,
  Search,
  Calendar,
  X,
  Box,
  ChevronDown,
  RotateCcw,
  Warehouse,
} from "lucide-react";
import { PencilIcon, TrashBinIcon, PlusIcon } from "@/icons";
import Pagination from "@/components/ui/pagination/Pagination";
import TableLoader from "@/components/ui/TableLoader";
import DatePickerModal from "@/components/ui/datepicker/DatePickerModal";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import { warehouseService } from "@/services/warehouseService";
import { usePermission } from "@/hooks/usePermission";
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
    },
  };
}

export default function WarehouseContent() {
  const { canCreate, canEdit, canDelete } = usePermission("/warehouse");
  const router = useRouter();
  const pathname = usePathname();

  const [summaryData, setSummaryData] = useState<WarehouseDailySummaryItem[]>(
    [],
  );
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(() => readUrlState().page);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search State
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchParams, setSearchParams] = useState(() => readUrlState().search);
  const [tempSearch, setTempSearch] = useState(searchParams);

  useEffect(() => {
    const params = new URLSearchParams();
    if (currentPage > 1) params.set("page", String(currentPage));
    if (searchParams.jobNo) params.set("jobNo", searchParams.jobNo);
    if (searchParams.productCode)
      params.set("productCode", searchParams.productCode);
    if (searchParams.startDate)
      params.set("startDate", searchParams.startDate);
    if (searchParams.endDate) params.set("endDate", searchParams.endDate);
    const qs = params.toString();
    const newUrl = qs ? `${pathname}?${qs}` : pathname;
    const current = window.location.pathname + window.location.search;
    if (current !== newUrl) {
      window.history.replaceState(null, "", newUrl);
    }
  }, [currentPage, searchParams, pathname]);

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

  const handleDateChange = (name: string, value: string) => {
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


  return (
    <div className="space-y-4 p-4 md:p-6">
      {/* 1. Header Section */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-brand-500">
            <Warehouse className="h-8 w-8" />
          </span>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-white/90">
            รายการส่งสินค้าเข้าคลัง
          </h2>
        </div>
        {canCreate && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-brand-500 hover:bg-brand-600 flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-md transition active:scale-95"
          >
            <PlusIcon />
            <span>ส่งสินค้าเข้าคลัง</span>
          </button>
        )}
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
              {/* วันที่ส่งเข้าคลัง (จาก - ถึง) */}
              <div className="space-y-2 sm:col-span-2 lg:col-span-2">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  วันที่ส่งเข้าคลัง (จาก – ถึง)
                </label>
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
            </div>

            <div className="mt-5 flex justify-end gap-2">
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
                <th className={`${dt.thCenter} w-32`}>จัดการ</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {isLoading ? (
                <TableLoader colSpan={6} />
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
                        {item.productCount}
                      </span>
                    </td>
                    <td className={`${dt.tdCenter} font-bold text-blue-600`}>
                      <span className="font-bold text-blue-600">
                        {item.jobCount}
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
                      <div className="flex justify-center space-x-2">
                        {/* ปุ่ม Edit - ทำหน้าที่เป็น View Detail */}
                        {canEdit && (
                          <button
                            onClick={() => handleEditClick(item)}
                            className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-700 dark:bg-blue-900/30"
                            title="View Details"
                          >
                            <PencilIcon />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDeleteClick(item)}
                            className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90 dark:border-red-700 dark:bg-red-900/30"
                            title="Delete"
                          >
                            <TrashBinIcon />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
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

      {/* --- MODAL: เลือกวันที่เพื่อสร้างข้อมูลใหม่ --- */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        showCloseButton={false}
        disableClickOutside={true}
        className="max-w-md overflow-hidden p-0"
      >
        {/* Modal Header */}
        <div className="bg-brand-500 flex items-center justify-between border-b border-slate-100 p-6 text-white">
          <div className="flex items-center space-x-3">
            <PlusIcon />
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
              <label className={form.label}>เลือกวันที่ *</label>
              <div className="w-full">
                <DatePickerModal
                  value={selectedDate}
                  onSelect={(v) => setSelectedDate(v)}
                  maxDate={new Date()}
                />
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex justify-end space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className={`${btn.base} ${btn.md} ${btn.secondary}`}
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className={`${btn.base} ${btn.md} ${btn.primary} px-8 uppercase`}
            >
              <PlusIcon />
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
        disableClickOutside={true}
        className="max-w-sm"
      >
        <div className="p-6">
          <h3 className="mb-2 text-lg font-bold text-slate-800 dark:text-white">
            ยืนยันการลบข้อมูล
          </h3>
          <p className="text-sm text-slate-500 dark:text-gray-400">
            คุณต้องการลบข้อมูลการรับเข้าของวันที่{" "}
            <span className="font-bold text-red-600">
              {itemToDelete ? formatDate(itemToDelete.date) : ""}
            </span>{" "}
            ใช่หรือไม่? ข้อมูลนี้จะไม่สามารถกู้คืนได้
          </p>
          <div className="mt-6 flex space-x-3">
            <button
              onClick={() => setShowDeleteModal(false)}
              className={`${btn.base} ${btn.md} ${btn.secondary} w-full`}
              disabled={isLoading}
            >
              ยกเลิก
            </button>
            <button
              onClick={confirmDelete}
              disabled={isLoading}
              className={`${btn.base} ${btn.md} ${btn.danger} w-full`}
            >
              {isLoading ? "กำลังลบ..." : "ลบ"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
