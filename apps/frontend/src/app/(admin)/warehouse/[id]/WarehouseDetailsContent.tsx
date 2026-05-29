"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Warehouse, Search } from "lucide-react";
import { PencilIcon, TrashBinIcon, PlusIcon } from "@/icons";
import TableLoader from "@/components/ui/TableLoader";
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
import { Modal } from "@/components/ui/modal";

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
  const [viewingItem, setViewingItem] = useState<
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
    remainderQty: number | null;
    productCode: string;
    jobNo: string;
  } | null>(null);

  // Delete whole receipt (header) state
  const [showDeleteReceipt, setShowDeleteReceipt] = useState(false);
  const [deleteReceiptLoading, setDeleteReceiptLoading] = useState(false);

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
      totalPcs += row.pieceQty != null ? row.pieceQty : rowSum * Number(row.qtyPerBox || 0);
      totalRemainder += Number(row.remainderQty || 0);
    });

    return { qty: totalQty, pcs: totalPcs + totalRemainder, remainder: totalRemainder };
  }, [details]);

  // Handle Open Add Modal
  const handleAddClick = () => {
    setEditingItem(undefined);
    setViewingItem(undefined);
    setShowModal(true);
  };

  // Handle Open Edit Modal
  const handleEditClick = (item: WarehouseInboundDetailItem) => {
    setEditingItem(item);
    setViewingItem(undefined);
    setShowModal(true);
  };

  // Handle Open View Modal (read-only — for COMPLETED jobs)
  const handleViewClick = (item: WarehouseInboundDetailItem) => {
    setEditingItem(undefined);
    setViewingItem(item);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingItem(undefined);
    setViewingItem(undefined);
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
            itemPackId: data.itemPackId || undefined,
            qtyPerBox: Number(data.qtyPerBox),
            remainderQty: data.remainderQty === "" ? null : Number(data.remainderQty),
            slots: data.slots,
          },
        ]
      };

      // Call API
      const res = await warehouseService.saveInbound(payload);

      const isEditing = !!editingItem;
      setShowModal(false);
      setEditingItem(undefined);
      setViewingItem(undefined);

      if (res.data.success) {
        // After a successful save (create or update), just refetch the data.
        // No need for router.push anymore. The fetchData function will handle the loading state.
        await fetchData(inboundId);
        toast.success(isEditing ? "แก้ไขข้อมูลสำเร็จ" : "เพิ่มรายการเข้าคลังสำเร็จ");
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
      remainderQty: item.remainderQty ?? null,
      productCode: item.productCode,
      jobNo: item.jobNo
    });
    setIsSlotsModalOpen(true);
  };

  // Delete the whole receipt — only allowed when it has no items (ลบรายการลูกให้หมดก่อน)
  const handleDeleteReceipt = async () => {
    try {
      setDeleteReceiptLoading(true);
      const res = await warehouseService.deleteInbound(inboundId);
      if (res.data.success) {
        toast.success("ลบรายการรับเข้าเรียบร้อยแล้ว");
        router.push("/warehouse");
      } else {
        toast.error(res.data.message || "เกิดข้อผิดพลาด");
        setDeleteReceiptLoading(false);
      }
    } catch (err) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr?.response?.data?.message || "ระบบขัดข้อง ไม่สามารถลบได้");
      setDeleteReceiptLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-65px)] flex-col overflow-hidden bg-[#f8fafc] font-sans text-slate-800">
      {/* --- 1. TOP HEADER BAR (sticky within this container) --- */}
      <div className="sticky top-0 z-30 flex shrink-0 flex-row items-center justify-between gap-4 border-b border-slate-200 bg-white p-4 shadow-sm md:px-6 md:py-4 lg:px-8 w-full">
        {/* Left side: Icon & Title */}
        <div className="flex shrink-0 items-center space-x-3">
          <span className="text-blue-600 dark:text-blue-400">
            <Warehouse size={24} />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800 dark:text-white shrink-0">
              <span className="hidden sm:inline">สินค้าส่งเข้าคลังประจำวันที่ : </span>
              <span className="sm:hidden">วันที่ : </span>
              <span className="text-brand-600 dark:text-brand-400">
                {loading ? "Loading..." : formatDate(headerDate)}
              </span>
            </h1>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2 lg:gap-3">
          {canDelete && (
            <button
              onClick={() => setShowDeleteReceipt(true)}
              className={`${btn.base} rounded-lg border border-red-200 bg-red-50 px-2 py-1.5 text-[10px] font-bold text-red-600 shadow-sm transition-all hover:bg-red-100 active:scale-95 sm:px-3 sm:py-2 sm:text-xs md:px-4 md:py-2.5 md:text-sm lg:px-5 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30 flex items-center gap-1 uppercase whitespace-nowrap`}
            >
              <TrashBinIcon />
              <span className="hidden sm:inline">ลบรายการรับเข้า</span>
              <span className="sm:hidden">ลบ</span>
            </button>
          )}
          {canDelete && (
            <div aria-hidden className="mx-0.5 h-6 w-px shrink-0 self-center bg-gray-200 dark:bg-gray-700 sm:h-8" />
          )}
          <button
            onClick={() => {
              if (window.history.length > 1) {
                router.back();
              } else {
                router.push("/warehouse");
              }
            }}
            className={`${btn.base} rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-[10px] font-bold text-gray-700 shadow-sm transition-all hover:bg-gray-50 active:scale-95 sm:px-3 sm:py-2 sm:text-xs md:px-4 md:py-2.5 md:text-sm lg:px-5 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 flex items-center gap-1 uppercase whitespace-nowrap`}
          >
            <ChevronLeft size={14} className="sm:h-4 sm:w-4" />
            <span>กลับ</span>
          </button>
          {canCreate && (
            <button
              onClick={handleAddClick}
              className={`${btn.base} bg-brand-500 rounded-lg px-2 py-1.5 text-[10px] font-bold text-white shadow-md transition-all hover:bg-brand-600 active:scale-95 sm:px-3 sm:py-2 sm:text-xs md:px-4 md:py-2.5 md:text-sm lg:px-5 flex items-center gap-1 uppercase whitespace-nowrap`}
            >
              <PlusIcon />
              <span className="hidden lg:inline">เพิ่มการส่งสินค้า</span>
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
                  <th className={`${dt.thCenter} w-28`}>ที่จัดเก็บ</th>
                  <th className={`${dt.thCenter} w-24`}>จน. ชิ้น/กล่อง</th>
                  <th className={`${dt.thCenter} w-24`}>
                    รวม (กล่อง)
                  </th>
                  <th className={`${dt.thCenter} w-16`}>เศษ</th>
                  <th
                    className={`${dt.thCenter} w-32 bg-blue-50/50 text-blue-700 dark:bg-blue-900/10 dark:text-blue-400`}
                  >
                    รวม (ชิ้น)
                  </th>
                    <th className={`${dt.thCenter} w-32`}>จัดการ</th>
                </tr>
              </thead>
              <tbody className={dt.tbody}>
                {loading ? (
                  <TableLoader colSpan={9} />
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
                          {idx + 1}
                        </td>
                        <td className={`${dt.td}`}>
                          <div className="font-bold text-slate-700">{row.productCode}</div>
                          {row.productName && (
                            <div className="text-[11px] text-gray-500 dark:text-gray-400">
                              {row.productName}
                            </div>
                          )}
                        </td>
                        <td
                          className={`${dt.tdCenter} font-medium text-blue-600`}
                        >
                          <div>{row.jobNo}</div>
                          {row.jobStatusCode === "COMPLETED" && (
                            <div className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                              ปิดงานแล้ว
                            </div>
                          )}
                        </td>
                        <td className={`${dt.tdCenter} text-slate-500`}>
                          {row.locationName && (
                            <div className="font-semibold text-slate-700 dark:text-slate-300">{row.locationName}</div>
                          )}
                          <div className="text-[11px] text-gray-400">{row.location || "-"}</div>
                        </td>
                        <td className={`${dt.tdCenter} text-slate-600`}>
                          {row.qtyPerBox}
                        </td>
                        <td
                          className={`${dt.tdCenter} font-black text-slate-800 dark:text-slate-200`}
                        >
                          {rowSum}
                        </td>
                        <td className={`${dt.tdCenter} text-gray-400 font-bold`}>
                          {row.remainderQty || "-"}
                        </td>
                        <td
                          className={`${dt.tdCenter} bg-blue-50/50 font-black text-blue-700 dark:bg-blue-900/20`}
                        >
                          {((row.pieceQty ?? rowTotalPcs) + Number(row.remainderQty || 0)).toLocaleString()}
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
                             {canEdit && row.jobStatusCode !== "COMPLETED" && (
                               <button
                                 onClick={() => handleEditClick(row)}
                                 className={`${btn.icon} text-blue-400 hover:text-blue-600 hover:bg-blue-50`}
                                 title="Edit Item"
                               >
                                 <PencilIcon />
                               </button>
                             )}
                             {canDelete && row.jobStatusCode !== "COMPLETED" && (
                               <button
                                 onClick={() => handleDeleteClick(row)}
                                 className={`${btn.icon} text-red-400 hover:text-red-600 hover:bg-red-50`}
                                 title="Delete Item"
                               >
                                 <TrashBinIcon />
                               </button>
                             )}
                             {row.jobStatusCode === "COMPLETED" && (
                               <button
                                 onClick={() => handleViewClick(row)}
                                 className={`${btn.icon} text-gray-500 hover:text-gray-700 hover:bg-gray-100`}
                                 title="ดูข้อมูล (อ่านอย่างเดียว)"
                               >
                                 <Search size={18} />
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
                      colSpan={5}
                      className="px-6 py-4 text-right text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400"
                    >
                      รวมทั้งหมด
                    </td>
                    <td className="px-2 py-4 text-center text-base font-black text-blue-700 dark:text-blue-400">
                      {grandTotals.qty.toLocaleString()}
                    </td>
                    <td className="px-2 py-4 text-center text-base font-black text-blue-700 dark:text-blue-400">
                      {grandTotals.remainder.toLocaleString()}
                    </td>
                    <td className="px-2 py-4 text-center text-lg font-black text-blue-700 dark:text-blue-400">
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

      {/* --- ADD / EDIT / VIEW MODAL COMPONENT --- */}
      {showModal && (() => {
        const activeItem = viewingItem ?? editingItem;
        return (
          <AddInboundItemModal
            key={activeItem ? activeItem.id : "new"}
            isOpen={showModal}
            onClose={handleCloseModal}
            onSave={handleSave}
            existingJobIds={details.map((d) => d.jobOrderId)}
            initialData={
              activeItem
                ? {
                  productCode: activeItem.productCode,
                  jobNo: activeItem.jobNo,
                  jobOrderId: activeItem.jobOrderId,
                  location: activeItem.location,
                  qtyPerBox: activeItem.qtyPerBox,
                  remainderQty: activeItem.remainderQty ?? "",
                  slots: activeItem.slots,
                }
                : undefined
            }
            isEditing={!!editingItem}
            isReadOnly={!!viewingItem}
          />
        );
      })()}

      {/* --- DELETE CONFIRMATION MODAL --- */}
      {itemToDelete && (
        <ConfirmationModal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={handleConfirmDelete}
          title="ยืนยันการลบรายการ"
          message={`คุณแน่ใจหรือไม่ว่าต้องการลบสินค้า ${itemToDelete.productCode} (Job No: ${itemToDelete.jobNo})? การกระทำนี้ไม่สามารถย้อนกลับได้`}
          confirmText="ลบ"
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
          remainderQty={slotsModalData.remainderQty}
          productCode={slotsModalData.productCode}
          jobNo={slotsModalData.jobNo}
        />
      )}

      {/* --- DELETE WHOLE RECEIPT MODAL --- */}
      <Modal
        isOpen={showDeleteReceipt}
        onClose={() => !deleteReceiptLoading && setShowDeleteReceipt(false)}
        showCloseButton={false}
        className="max-w-sm"
        disableClickOutside={true}
      >
        {details.length > 0 ? (
          <div className="p-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-500 dark:bg-amber-900/20 dark:text-amber-400">
              <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
              </svg>
            </div>
            <h3 className="mb-2 text-lg font-bold text-gray-800 dark:text-white/90">
              ไม่สามารถลบรายการรับเข้าได้
            </h3>
            <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
              กรุณาลบรายการสินค้าทั้งหมดออกจากรายการรับเข้านี้ก่อน จึงจะลบได้
            </p>
            <button
              type="button"
              onClick={() => setShowDeleteReceipt(false)}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-600 transition hover:bg-gray-50 active:scale-95 dark:border-gray-700 dark:bg-white/[0.05] dark:text-gray-300"
            >
              เข้าใจแล้ว
            </button>
          </div>
        ) : (
          <div className="p-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-900/20 dark:text-red-400">
              <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.16-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.04-2.09 1.02-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
              </svg>
            </div>
            <h3 className="mb-2 text-lg font-bold text-gray-800 dark:text-white/90">
              ยืนยันการลบรายการรับเข้า?
            </h3>
            <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
              ต้องการลบรายการรับเข้าประจำวันที่{" "}
              <span className="font-bold text-red-600">{formatDate(headerDate)}</span>{" "}
              อย่างถาวรหรือไม่?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteReceipt(false)}
                disabled={deleteReceiptLoading}
                className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-600 transition hover:bg-gray-50 active:scale-95 disabled:opacity-50 dark:border-gray-700 dark:bg-white/[0.05] dark:text-gray-300"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleDeleteReceipt}
                disabled={deleteReceiptLoading}
                className="flex-1 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-red-600 active:scale-95 disabled:opacity-50"
              >
                {deleteReceiptLoading ? "กำลังลบ..." : "ลบถาวร"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

