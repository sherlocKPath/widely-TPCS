"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Database, Plus, Edit2, Trash2 } from "lucide-react";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { warehouseService } from "@/services/warehouseService";
import { usePermission } from "@/hooks/usePermission";
import type {
  WarehouseInboundDetailItem,
  WarehouseInboundSaveRequest,
} from "@/types/warehouse";
import AddInboundItemModal, {
  InboundItemFormData,
} from "./components/AddInboundItemModal";
import { toast } from "sonner";
import ConfirmationModal from "./components/ConfirmationModal";
import SlotsDetailsModal from "./components/SlotsDetailsModal";

interface WarehouseDetailsContentProps {
  inboundId: string; // รับได้ทั้ง GUID และ Date String (YYYY-MM-DD)
}

// Helper to format date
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

export default function WarehouseDetailsContent({
  inboundId,
}: WarehouseDetailsContentProps) {
  const router = useRouter();
  const { canCreate, canEdit, canDelete, canView } = usePermission("/warehouse");
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState<WarehouseInboundDetailItem[]>([]);
  const [headerDate, setHeaderDate] = useState<string>("");

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<
    WarehouseInboundDetailItem | undefined
  >(undefined);

  // State for delete confirmation modal
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] =
    useState<WarehouseInboundDetailItem | null>(null);

  // Slots Detail Modal State
  const [isSlotsModalOpen, setIsSlotsModalOpen] = useState(false);
  const [slotsModalData, setSlotsModalData] = useState<{
    slots: (number | null)[];
    productCode: string;
    jobNo: string;
  } | null>(null);

  // Fetch Data from API
  const fetchData = useCallback(async (idToFetch: string) => {
    setLoading(true);
    try {
      // The API is called with the inboundId (which can be a GUID or a date string)
      const res = await warehouseService.getInboundDetail(idToFetch);

      if (res.data.success && res.data.data) {
        setDetails(res.data.data.items);
        setHeaderDate(res.data.data.date);
      } else {
        console.error("API Error:", res.data.message);
        setDetails([]); // Clear data on failure
      }
    } catch (error) {
      console.error("Error fetching details:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // This effect is called when the component loads or when inboundId changes.
    // The API now handles both new (date string) and existing (GUID) inbound IDs,
    // so we can just call fetchData directly.
    fetchData(inboundId);
  }, [inboundId, fetchData]);

  // Calculate Grand Totals
  const grandTotals = useMemo(() => {
    let totalQty = 0;
    let totalPcs = 0;
    let totalRemainder = 0;

    details.forEach((row) => {
      const slots = Array.isArray(row.slots) ? row.slots : [];
      let rowSum = 0;

      for (const slotVal of slots) {
        rowSum += Number(slotVal ?? 0);
      }

      totalQty += rowSum;
      totalPcs += rowSum * Number(row.qtyPerBox || 0);
      totalRemainder += Number(row.remainderQty || 0);
    });

    return { qty: totalQty, pcs: totalPcs, remainder: totalRemainder };
  }, [details]);

  // Handle Open Add Modal
  const handleAddClick = () => {
    setEditingItem(undefined);
    setShowModal(true);
  };

  // Handle Open Edit Modal
  const handleEditClick = (item: WarehouseInboundDetailItem) => {
    setEditingItem(item);
    setShowModal(true);
  };

  // Handle Save (Received from Modal)
  const handleSave = async (data: InboundItemFormData) => {
    try {
      setLoading(true);

      const payload: WarehouseInboundSaveRequest = {
        // Send inboundId (date string or GUID) directly.
        // The backend handles creation/updates based on this.
        id: inboundId,
        // headerDate is set by the initial fetch, ensuring it's always correct.
        receiptDate: headerDate,
        items: [
          {
            // Map data from modal form to DTO item
            id: editingItem?.id, // Send item ID if editing an existing item
            productCode: data.productCode,
            jobOrderId: data.jobOrderId,
            location: data.location,
            qtyPerBox: Number(data.qtyPerBox),
            remainderQty: data.remainderQty === "" ? null : Number(data.remainderQty),
            slots: data.slots,
          },
        ]
      };

      // Call API
      const res = await warehouseService.saveInbound(payload);

      setShowModal(false);
      setEditingItem(undefined);

      if (res.data.success) {
        // After a successful save (create or update), just refetch the data.
        // No need for router.push anymore. The fetchData function will handle the loading state.
        await fetchData(inboundId);
        toast.success("บันทึกข้อมูลสำเร็จ");
      } else {
        toast.error(`บันทึกไม่สำเร็จ: ${res.data.message}`);
        setLoading(false); // Manually stop loading on API-level failure
      }
    } catch (err) {
      console.error(err);
      toast.error("บันทึกไม่สำเร็จ");
      setLoading(false); // Manually stop loading on network/exception
    }
  };

  // Function to open delete confirmation modal
  const handleDeleteClick = (item: WarehouseInboundDetailItem) => {
    setItemToDelete(item);
    setIsDeleteModalOpen(true);
  };

  // Function to confirm deletion
  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      setLoading(true);
      await warehouseService.deleteInboundItem(itemToDelete.id);

      setIsDeleteModalOpen(false);
      setItemToDelete(null);
      await fetchData(inboundId); // Reload data after deletion
      toast.success("ลบข้อมูลสำเร็จ");
    } catch (err) {
      console.error("Failed to delete item:", err);
      toast.error("ลบข้อมูลไม่สำเร็จ");
      setLoading(false); // Stop loading on error
    }
  };

  const handleViewSlotsClick = (item: WarehouseInboundDetailItem) => {
    setSlotsModalData({
      slots: item.slots || [],
      productCode: item.productCode,
      jobNo: item.jobNo
    });
    setIsSlotsModalOpen(true);
  };

  return (
    <div className="flex h-[calc(100vh-65px)] flex-col overflow-hidden bg-[#f8fafc] font-sans text-slate-800">
      {/* --- 1. TOP HEADER BAR (sticky within this container) --- */}
      <div className="sticky top-0 z-30 flex shrink-0 flex-row items-center justify-between gap-4 border-b border-slate-200 bg-white p-4 shadow-sm md:px-6 md:py-4 lg:px-8 w-full">
        {/* Left side: Icon & Title */}
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="flex shrink-0 items-center justify-center rounded-lg bg-indigo-50 p-1.5 text-indigo-600 md:p-2 dark:bg-indigo-900/30 dark:text-indigo-400">
            <Database size={18} className="md:h-5 md:w-5" />
          </div>
          <h1 className="text-base font-black tracking-tight text-slate-800 uppercase sm:text-lg md:text-xl dark:text-white shrink-0">
            <span className="hidden sm:inline">สินค้าส่งเข้าคลังประจำวันที่ : </span>
            <span className="sm:hidden">วันที่ : </span>
            <span className="text-indigo-600 dark:text-indigo-400">
              {loading ? "Loading..." : formatDate(headerDate)}
            </span>
          </h1>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2 lg:gap-3">
          <button
            onClick={() => router.push("/warehouse")}
            className={`${btn.base} rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-[10px] font-bold text-gray-700 shadow-sm transition-all hover:bg-gray-50 active:scale-95 sm:px-3 sm:py-2 sm:text-xs md:px-4 md:py-2.5 md:text-sm lg:px-5 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 flex items-center gap-1 uppercase whitespace-nowrap`}
          >
            <ChevronLeft size={14} className="sm:h-4 sm:w-4" />
            <span className="hidden lg:inline">กลับหน้าหลัก</span>
            <span className="lg:hidden">กลับ</span>
          </button>
          {canCreate && (
            <button
              onClick={handleAddClick}
              className={`${btn.base} bg-brand-500 rounded-lg px-2 py-1.5 text-[10px] font-bold text-white shadow-md transition-all hover:bg-brand-600 active:scale-95 sm:px-3 sm:py-2 sm:text-xs md:px-4 md:py-2.5 md:text-sm lg:px-5 flex items-center gap-1 uppercase whitespace-nowrap`}
            >
              <Plus size={14} className="sm:h-[16px] sm:w-[16px]" />
              <span className="hidden lg:inline">เพิ่มรายการสินค้า</span>
              <span className="lg:hidden">เพิ่มรายการ</span>
            </button>
          )}
        </div>
      </div>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 overflow-y-auto no-scrollbar p-6 pb-20 lg:p-8 lg:pb-20">
        {/* --- 2. TABLE CONTENT --- */}
        <div className={dt.wrapper}>
          <div className={dt.scrollArea}>
            <table className={dt.table}>
              <thead className={dt.thead}>
                <tr>
                  <th className={`${dt.thCenter} w-16`}>ลำดับ</th>
                  <th className={`${dt.th} w-48`}>รหัสสินค้า</th>
                  <th className={`${dt.thCenter} w-28`}>Job No.</th>
                  <th className={`${dt.thCenter} w-20`}>Location</th>
                  <th className={`${dt.thCenter} w-24 text-indigo-600`}>
                    รวม (กล่อง)
                  </th>
                  <th className={`${dt.thCenter} w-16`}>เศษ</th>
                  <th className={`${dt.thCenter} w-24`}>ชิ้น/กล่อง</th>
                  <th
                    className={`${dt.thCenter} w-32 bg-blue-50/50 text-blue-700 dark:bg-blue-900/10 dark:text-blue-400`}
                  >
                    รวม (ชิ้น)
                  </th>
                  <th className={`${dt.thCenter} w-32`}>Tool</th>
                </tr>
              </thead>
              <tbody className={dt.tbody}>
                {loading ? (
                  <tr>
                    <td colSpan={9} className={dt.empty}>
                      Loading...
                    </td>
                  </tr>
                ) : details.length === 0 ? (
                  <tr>
                    <td colSpan={9} className={dt.empty}>
                      No records found.
                    </td>
                  </tr>
                ) : (
                  details.map((row, idx) => {
                    const slots = row.slots || [];
                    const rowSum: number = slots.reduce(
                      (a, b) => (a ?? 0) + (Number(b) || 0),
                      0,
                    ) as number;
                    const rowTotalPcs = (rowSum || 0) * (row.qtyPerBox || 0);
                    return (
                      <tr key={row.id} className={dt.tr}>
                        <td className={`${dt.tdCenter} text-gray-400`}>
                          #{idx + 1}
                        </td>
                        <td className={`${dt.td} font-bold text-slate-700`}>
                          {row.productCode}
                        </td>
                        <td
                          className={`${dt.tdCenter} font-medium text-blue-600`}
                        >
                          {row.jobNo}
                        </td>
                        <td className={`${dt.tdCenter} text-slate-500`}>
                          {row.location || "-"}
                        </td>
                        <td
                          className={`${dt.tdCenter} bg-indigo-50/30 font-black text-indigo-600 dark:bg-indigo-900/10`}
                        >
                          {rowSum}
                        </td>
                        <td className={`${dt.tdCenter} text-gray-400 font-bold`}>
                          {row.remainderQty || "-"}
                        </td>
                        <td className={`${dt.tdCenter} text-slate-600`}>
                          {row.qtyPerBox}
                        </td>
                        <td
                          className={`${dt.tdCenter} bg-blue-50/50 font-black text-blue-700 dark:bg-blue-900/20`}
                        >
                          {rowTotalPcs.toLocaleString()}
                        </td>
                        <td className={dt.tdCenter}>
                          <div className="flex justify-center space-x-1">
                            {canView && (
                              <button
                                onClick={() => handleViewSlotsClick(row)}
                                className={`${btn.icon} text-indigo-400 hover:text-indigo-600 hover:bg-indigo-50`}
                                title="View Slots"
                              >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" /></svg>
                              </button>
                            )}
                            {(canView && (canEdit || canDelete)) && (
                              <div className="w-px h-6 bg-slate-200 mx-1"></div>
                            )}
                            {canEdit && (
                              <button
                                onClick={() => handleEditClick(row)}
                                className={`${btn.icon} text-blue-400 hover:text-blue-600 hover:bg-blue-50`}
                                title="Edit Item"
                              >
                                <Edit2 size={16} />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                onClick={() => handleDeleteClick(row)}
                                className={`${btn.icon} text-red-400 hover:text-red-600 hover:bg-red-50`}
                                title="Delete Item"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {/* Table Footer (Grand Total) */}
              {!loading && details.length > 0 && (
                <tfoot className="border-t-2 border-gray-200 bg-gray-50 font-bold dark:border-gray-700 dark:bg-gray-800">
                  <tr>
                    <td
                      colSpan={4}
                      className="px-6 py-4 text-right text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400"
                    >
                      รวมทั้งหมด (Grand Total)
                    </td>
                    <td className="px-2 py-4 text-center text-base font-black text-indigo-700 dark:text-indigo-400">
                      {grandTotals.qty.toLocaleString()}
                    </td>
                    <td className="px-2 py-4 text-center text-base font-black text-gray-500">
                      {grandTotals.remainder.toLocaleString()}
                    </td>
                    <td></td>
                    <td className="bg-blue-100/50 px-2 py-4 text-center text-lg font-black text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                      {grandTotals.pcs.toLocaleString()}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </main>

      {/* --- ADD / EDIT MODAL COMPONENT --- */}
      {showModal && (
        <AddInboundItemModal
          key={editingItem ? editingItem.id : "new"}
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
          existingJobIds={details.map((d) => d.jobOrderId)}
          initialData={
            editingItem
              ? {
                productCode: editingItem.productCode,
                jobNo: editingItem.jobNo,
                jobOrderId: editingItem.jobOrderId,
                location: editingItem.location,
                qtyPerBox: editingItem.qtyPerBox,
                remainderQty: editingItem.remainderQty ?? "",
                slots: editingItem.slots,
              }
              : undefined
          }
          isEditing={!!editingItem}
        />
      )}

      {/* --- DELETE CONFIRMATION MODAL --- */}
      {itemToDelete && (
        <ConfirmationModal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={handleConfirmDelete}
          title="ยืนยันการลบรายการ"
          message={`คุณแน่ใจหรือไม่ว่าต้องการลบสินค้า ${itemToDelete.productCode} (Job No: ${itemToDelete.jobNo})? การกระทำนี้ไม่สามารถย้อนกลับได้`}
          confirmText="ยืนยันการลบ"
          cancelText="ยกเลิก"
          isLoading={loading}
        />
      )}

      {/* --- SLOTS DETAILS MODAL --- */}
      {slotsModalData && (
        <SlotsDetailsModal
          isOpen={isSlotsModalOpen}
          onClose={() => setIsSlotsModalOpen(false)}
          slots={slotsModalData.slots}
          productCode={slotsModalData.productCode}
          jobNo={slotsModalData.jobNo}
        />
      )}
    </div>
  );
}

