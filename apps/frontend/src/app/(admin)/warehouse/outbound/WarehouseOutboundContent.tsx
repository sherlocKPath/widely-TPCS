"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Plus,
  Search,
  Calendar,
  Edit2,
  Trash2,
  X,
  PackageOpen,
  ChevronDown,
  RotateCcw,
} from "lucide-react";
import Pagination from "@/components/ui/pagination/Pagination";
import { Modal } from "@/components/ui/modal";
import { toast } from "sonner";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import { warehouseOutboundService } from "@/services/warehouseOutboundService";
import { usePermission } from "@/hooks/usePermission";
import type { WarehouseOutboundSummaryItem } from "@/types/warehouse";

const PAGE_SIZE = 10;
const EMPTY_SEARCH = {
  startDate: "",
  endDate: "",
};

const formatDate = (dateString: string) => {
  if (!dateString) return "-";
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return dateString;
  }
};

function readUrlState(): { page: number; search: typeof EMPTY_SEARCH } {
  if (typeof window === "undefined") {
    return { page: 1, search: EMPTY_SEARCH };
  }
  const params = new URLSearchParams(window.location.search);
  const page = Math.max(1, parseInt(params.get("page") || "1", 10) || 1);
  return {
    page,
    search: {
      startDate: params.get("startDate") || "",
      endDate: params.get("endDate") || "",
    },
  };
}

export default function WarehouseOutboundContent() {
  const { canCreate, canEdit, canDelete } = usePermission("/warehouse");
  const router = useRouter();
  const pathname = usePathname();

  const [summaryData, setSummaryData] = useState<WarehouseOutboundSummaryItem[]>([]);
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
  const [itemToDelete, setItemToDelete] = useState<WarehouseOutboundSummaryItem | null>(null);

  const fetchSummary = useCallback(
    async (filters: typeof EMPTY_SEARCH, page: number) => {
      try {
        setIsLoading(true);
        setError(null);

        const params = {
          page,
          pageSize: PAGE_SIZE,
          ...(filters.startDate && { startDate: filters.startDate }),
          ...(filters.endDate && { endDate: filters.endDate }),
        };

        const res = await warehouseOutboundService.getDailyOutboundSummary(params);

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
        console.error("Failed to fetch outbound summary:", err);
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

  const handlePageChange = (page: number) => setCurrentPage(page);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) return;

    const isDuplicateDate = summaryData.some(
      (item) => item.date.split("T")[0] === selectedDate,
    );

    if (isDuplicateDate) {
      toast.error("มีรายการเบิกของวันนี้อยู่แล้ว กรุณาเลือกวันที่อื่น หรือไปแก้ไขรายการเดิม");
      return;
    }

    try {
      setIsLoading(true);
      const res = await warehouseOutboundService.createEmptyOutbound(selectedDate);

      if (res.data.success && res.data.data) {
        toast.success("สร้างรายการเบิกสินค้าสำเร็จ");
        const newId = res.data.data;
        router.push(`/warehouse/outbound/${newId}`);
      } else {
        toast.error(`ไม่สามารถสร้างรายการได้: ${res.data.message}`);
      }
    } catch (error) {
      console.error("Failed to create outbound:", error);
      toast.error("เกิดข้อผิดพลาดในการสร้างรายการ");
    } finally {
      setShowCreateModal(false);
      setIsLoading(false);
    }
  };

  const handleEditClick = (item: WarehouseOutboundSummaryItem) => {
    router.push(`/warehouse/outbound/${item.id}`);
  };

  const handleDeleteClick = (item: WarehouseOutboundSummaryItem) => {
    setItemToDelete(item);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      setIsLoading(true);
      const res = await warehouseOutboundService.deleteOutbound(itemToDelete.id);

      if (res.data.success) {
        await fetchSummary(searchParams, currentPage);
        toast.success("ลบข้อมูลสำเร็จ");
      } else {
        toast.error(`เกิดข้อผิดพลาด: ${res.data.message}`);
      }
    } catch (err) {
      console.error("Failed to delete outbound:", err);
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
          <span className="text-orange-500">
            <PackageOpen className="h-8 w-8" />
          </span>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-white/90">
            รายการเบิกสินค้าออกจากคลัง
          </h2>
        </div>
        {canCreate && (
          <button
            onClick={() => setShowCreateModal(true)}
            className={`${btn.base} ${btn.md} ${btn.primary}`}
          >
            <Plus size={16} />
            <span>สร้างใบเบิกสินค้า</span>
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
              <div className={form.field}>
                <label className={form.label}>
                  วันที่เบิกสินค้า (จาก – ถึง)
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
                <th className={dt.th}>วันที่เบิกสินค้า</th>
                <th className={dt.thCenter}>จำนวนตามรหัสสินค้า</th>
                <th className={dt.thCenter}>จำนวนตาม Job No.</th>
                <th className={`${dt.thCenter} text-orange-600`}>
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
                    ไม่พบข้อมูลรายการเบิกสินค้า...
                  </td>
                </tr>
              ) : (
                summaryData.map((item, idx) => (
                  <tr key={idx} className={dt.tr}>
                    <td className={dt.td}>
                      <div className="flex items-center space-x-3 text-slate-700">
                        <div className="rounded-lg bg-orange-100 p-2 text-orange-400">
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
                      {item.jobCount} Jobs
                    </td>
                    <td className={`${dt.tdCenter} font-black text-orange-600`}>
                      {item.totalBoxes.toLocaleString()}
                    </td>
                    <td className={`${dt.tdCenter} font-black text-blue-700`}>
                      {item.totalPcs.toLocaleString()}
                    </td>
                    <td className={dt.td}>
                      <div className="flex items-center justify-center space-x-2">
                        {canEdit && (
                          <button
                            onClick={() => handleEditClick(item)}
                            className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90"
                            title="View / Edit Details"
                          >
                            <Edit2 size={14} />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDeleteClick(item)}
                            className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90"
                            title="Delete"
                          >
                            <Trash2 size={14} />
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

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          pageSize={PAGE_SIZE}
          onPageChange={handlePageChange}
        />
      </div>

      {/* --- MODAL: สร้างใบเบิกสินค้าใหม่ --- */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        showCloseButton={false}
        className="max-w-md overflow-hidden p-0"
      >
        <div className="flex items-center justify-between border-b border-slate-100 bg-orange-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Plus size={24} />
            <h3 className="text-lg font-black tracking-tight uppercase">
              สร้างใบเบิกสินค้าใหม่
            </h3>
          </div>
          <button
            onClick={() => setShowCreateModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/10"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleCreate} className="flex flex-col">
          <div className="space-y-6 p-8">
            <div className={form.field}>
              <label className={form.label}>เลือกวันที่ (Date Selection)</label>
              <input
                required
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className={`${form.input} w-full text-center font-bold text-slate-700`}
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className={`${btn.base} ${btn.md} ${btn.secondary} uppercase tracking-widest`}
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
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
            <Trash2 className="h-8 w-8 text-red-600" />
          </div>
          <h3 className="mb-2 text-xl font-black tracking-tight text-slate-800">
            ยืนยันการลบข้อมูล
          </h3>
          <p className="text-sm text-slate-500">
            คุณต้องการลบข้อมูลการเบิกสินค้าของวันที่{" "}
            <span className="font-bold text-red-600">
              {itemToDelete ? formatDate(itemToDelete.date) : ""}
            </span>{" "}
            ใช่หรือไม่? ข้อมูลนี้จะไม่สามารถกู้คืนได้
          </p>
        </div>

        <div className="flex space-x-3 p-8 pt-4">
          <button
            onClick={() => setShowDeleteModal(false)}
            className={`${btn.ghost} flex-1 rounded-2xl py-4 font-black uppercase tracking-widest text-slate-500`}
            disabled={isLoading}
          >
            ยกเลิก
          </button>
          <button
            onClick={confirmDelete}
            disabled={isLoading}
            className={`${btn.base} flex-1 rounded-2xl bg-red-500 py-4 font-black uppercase text-white shadow-xl shadow-red-100 hover:bg-red-600`}
          >
            <span>{isLoading ? "กำลังลบ..." : "ลบข้อมูล"}</span>
          </button>
        </div>
      </Modal>
    </div>
  );
}
