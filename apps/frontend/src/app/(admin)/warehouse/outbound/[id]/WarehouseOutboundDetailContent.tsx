"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, PackageOpen, Plus, Edit2, Trash2 } from "lucide-react";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { warehouseOutboundService } from "@/services/warehouseOutboundService";
import { usePermission } from "@/hooks/usePermission";
import type {
  WarehouseOutboundDetailItem,
  WarehouseOutboundSaveRequest,
} from "@/types/warehouse";
import AddOutboundItemModal, {
  OutboundItemFormData,
} from "./components/AddOutboundItemModal";
import ConfirmationModal from "./components/ConfirmationModal";
import { toast } from "sonner";

interface WarehouseOutboundDetailContentProps {
  outboundId: string;
}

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

export default function WarehouseOutboundDetailContent({
  outboundId,
}: WarehouseOutboundDetailContentProps) {
  const router = useRouter();
  const { canCreate, canEdit, canDelete } = usePermission("/warehouse");

  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState<WarehouseOutboundDetailItem[]>([]);
  const [headerDate, setHeaderDate] = useState<string>("");

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<
    WarehouseOutboundDetailItem | undefined
  >(undefined);

  // Delete Confirmation Modal
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] =
    useState<WarehouseOutboundDetailItem | null>(null);

  // Fetch Data
  const fetchData = useCallback(async (idToFetch: string) => {
    setLoading(true);
    try {
      const res = await warehouseOutboundService.getOutboundDetail(idToFetch);

      if (res.data.success && res.data.data) {
        setDetails(res.data.data.items);
        setHeaderDate(res.data.data.date);
      } else {
        console.error("API Error:", res.data.message);
        setDetails([]);
      }
    } catch (error) {
      console.error("Error fetching outbound details:", error);
      toast.error("เกิดข้อผิดพลาดในการโหลดข้อมูล");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(outboundId);
  }, [outboundId, fetchData]);

  // Grand Totals
  const grandTotals = useMemo(() => {
    const totalBoxes = details.reduce(
      (sum, row) => sum + (Number(row.totalQty) || 0),
      0,
    );
    const totalPcs = details.reduce(
      (sum, row) => sum + (Number(row.pieceQty) || 0),
      0,
    );
    return { boxes: totalBoxes, pcs: totalPcs };
  }, [details]);

  const handleAddClick = () => {
    setEditingItem(undefined);
    setShowModal(true);
  };

  const handleEditClick = (item: WarehouseOutboundDetailItem) => {
    setEditingItem(item);
    setShowModal(true);
  };

  const handleSave = async (data: OutboundItemFormData) => {
    try {
      setLoading(true);

      const payload: WarehouseOutboundSaveRequest = {
        id: outboundId,
        issueDate: headerDate,
        items: [
          {
            id: editingItem?.id,
            productCode: data.productCode,
            jobOrderId: data.jobOrderId || undefined,
            location: data.location || undefined,
            qtyPerBox: Number(data.qtyPerBox),
            totalQty: Number(data.totalQty),
            pieceQty: data.pieceQty !== "" ? Number(data.pieceQty) : undefined,
            remark: data.remark || undefined,
          },
        ],
      };

      const res = await warehouseOutboundService.saveOutbound(payload);

      setShowModal(false);
      setEditingItem(undefined);

      if (res.data.success) {
        await fetchData(outboundId);
        toast.success("บันทึกข้อมูลสำเร็จ");
      } else {
        toast.error(`บันทึกไม่สำเร็จ: ${res.data.message}`);
        setLoading(false);
      }
    } catch (err) {
      console.error(err);
      toast.error("บันทึกไม่สำเร็จ");
      setLoading(false);
    }
  };

  const handleDeleteClick = (item: WarehouseOutboundDetailItem) => {
    setItemToDelete(item);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      setLoading(true);
      await warehouseOutboundService.deleteOutboundItem(itemToDelete.id);
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
      await fetchData(outboundId);
      toast.success("ลบข้อมูลสำเร็จ");
    } catch (err) {
      console.error("Failed to delete item:", err);
      toast.error("ลบข้อมูลไม่สำเร็จ");
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-65px)] flex-col overflow-hidden bg-[#f8fafc] font-sans text-slate-800">
      {/* --- 1. TOP HEADER BAR --- */}
      <div className="sticky top-0 z-30 flex shrink-0 flex-col items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-5 shadow-sm md:flex-row lg:px-8">
        <div className="flex items-center space-x-3">
          <span className="text-orange-500">
            <PackageOpen size={24} />
          </span>
          <h1 className="text-2xl font-black tracking-tight text-slate-800 uppercase dark:text-white">
            เบิกสินค้าออกจากคลัง :{" "}
            <span className="text-orange-500">
              {loading ? "Loading..." : formatDate(headerDate)}
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (window.history.length > 1) {
                router.back();
              } else {
                router.push("/warehouse/outbound");
              }
            }}
            className={`${btn.base} ${btn.md} ${btn.secondary} uppercase`}
          >
            <ChevronLeft size={16} /> <span>Back to list</span>
          </button>
          {canCreate && (
            <button
              onClick={handleAddClick}
              className={`${btn.base} ${btn.md} ${btn.primary} uppercase`}
            >
              <Plus size={18} />
              <span>เพิ่มรายการสินค้า</span>
            </button>
          )}
        </div>
      </div>

      <main className="no-scrollbar mx-auto w-full max-w-7xl flex-1 space-y-6 overflow-y-auto p-6 pb-20 lg:p-8 lg:pb-20">
        {/* --- 2. TABLE CONTENT --- */}
        <div className={dt.wrapper}>
          <div className={dt.scrollArea}>
            <table className={dt.table}>
              <thead className={dt.thead}>
                <tr>
                  <th className={`${dt.thCenter} w-16`}>ลำดับ</th>
                  <th className={`${dt.th} w-48`}>รหัสสินค้า</th>
                  <th className={`${dt.thCenter} w-32`}>Job No.</th>
                  <th className={`${dt.thCenter} w-28`}>Location</th>
                  <th className={`${dt.thCenter} w-24`}>ชิ้น/กล่อง</th>
                  <th
                    className={`${dt.thCenter} w-28 text-orange-600`}
                  >
                    จำนวน (กล่อง)
                  </th>
                  <th
                    className={`${dt.thCenter} w-32 bg-blue-50/50 text-blue-700 dark:bg-blue-900/10 dark:text-blue-400`}
                  >
                    รวม (ชิ้น)
                  </th>
                  <th className={`${dt.thCenter} w-24`}>Remark</th>
                  <th className={`${dt.thCenter} w-24`}>Tool</th>
                </tr>
              </thead>
              <tbody className={dt.tbody}>
                {loading ? (
                  <tr>
                    <td colSpan={9} className={dt.empty}>
                      กำลังโหลดข้อมูล...
                    </td>
                  </tr>
                ) : details.length === 0 ? (
                  <tr>
                    <td colSpan={9} className={dt.empty}>
                      ยังไม่มีรายการสินค้า กดปุ่ม &quot;เพิ่มรายการสินค้า&quot; เพื่อเริ่มต้น
                    </td>
                  </tr>
                ) : (
                  details.map((row, idx) => (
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
                        {row.jobNo || "-"}
                      </td>
                      <td className={`${dt.tdCenter} text-slate-500`}>
                        {row.location || "-"}
                      </td>
                      <td className={`${dt.tdCenter} text-slate-600`}>
                        {row.qtyPerBox ?? "-"}
                      </td>
                      <td
                        className={`${dt.tdCenter} bg-orange-50/30 font-black text-orange-600 dark:bg-orange-900/10`}
                      >
                        {row.totalQty ?? "-"}
                      </td>
                      <td
                        className={`${dt.tdCenter} bg-blue-50/50 font-black text-blue-700 dark:bg-blue-900/20`}
                      >
                        {row.pieceQty != null
                          ? row.pieceQty.toLocaleString()
                          : "-"}
                      </td>
                      <td
                        className={`${dt.tdCenter} max-w-[120px] truncate text-xs text-gray-400`}
                        title={row.remark || ""}
                      >
                        {row.remark || "-"}
                      </td>
                      <td className={dt.tdCenter}>
                        <div className="flex justify-center space-x-1">
                          {canEdit && (
                            <button
                              onClick={() => handleEditClick(row)}
                              className={`${btn.icon} text-blue-400 hover:bg-blue-50 hover:text-blue-600`}
                              title="Edit Item"
                            >
                              <Edit2 size={16} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => handleDeleteClick(row)}
                              className={`${btn.icon} text-red-400 hover:bg-red-50 hover:text-red-600`}
                              title="Delete Item"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>

              {/* Grand Total Footer */}
              {!loading && details.length > 0 && (
                <tfoot className="border-t-2 border-gray-200 bg-gray-50 font-bold dark:border-gray-700 dark:bg-gray-800">
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-4 text-right text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400"
                    >
                      รวมทั้งหมด (Grand Total)
                    </td>
                    <td className="px-2 py-4 text-center text-base font-black text-orange-600 dark:text-orange-400">
                      {grandTotals.boxes.toLocaleString()}
                    </td>
                    <td className="bg-blue-100/50 px-2 py-4 text-center text-lg font-black text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                      {grandTotals.pcs.toLocaleString()}
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </main>

      {/* --- ADD / EDIT MODAL --- */}
      {showModal && (
        <AddOutboundItemModal
          key={editingItem ? editingItem.id : "new"}
          isOpen={showModal}
          onClose={() => {
            setShowModal(false);
            setEditingItem(undefined);
          }}
          onSave={handleSave}
          initialData={
            editingItem
              ? {
                  productCode: editingItem.productCode,
                  jobNo: editingItem.jobNo,
                  jobOrderId: editingItem.jobOrderId,
                  location: editingItem.location,
                  qtyPerBox: editingItem.qtyPerBox,
                  totalQty: editingItem.totalQty,
                  pieceQty: editingItem.pieceQty,
                  remark: editingItem.remark,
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
          onClose={() => {
            setIsDeleteModalOpen(false);
            setItemToDelete(null);
          }}
          onConfirm={handleConfirmDelete}
          title="ยืนยันการลบรายการ"
          message={`คุณแน่ใจหรือไม่ว่าต้องการลบสินค้า ${itemToDelete.productCode}${itemToDelete.jobNo ? ` (Job: ${itemToDelete.jobNo})` : ""}? การกระทำนี้ไม่สามารถย้อนกลับได้`}
          confirmText="ยืนยันการลบ"
          cancelText="ยกเลิก"
          isLoading={loading}
        />
      )}
    </div>
  );
}
