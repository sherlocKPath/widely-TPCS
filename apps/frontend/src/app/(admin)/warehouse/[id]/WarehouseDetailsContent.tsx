"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Database, Plus, Edit2, Trash2 } from "lucide-react";
// import { Modal } from "@/components/ui/modal"; // ลบ Modal เก่าออก
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
// import { form } from "@/styles/inputForm"; // ไม่ได้ใช้ form แล้วเพราะย้ายไป Modal
import { warehouseService } from "@/services/warehouseService";
import type {
  WarehouseInboundDetailItem,
  WarehouseInboundSaveRequest,
} from "@/types/warehouse";
import AddInboundItemModal, {
  InboundItemFormData,
} from "./components/AddInboundItemModal"; // Import Component ใหม่

interface WarehouseDetailsContentProps {
  inboundId: string; // ID ของ GoodsReceipt (GUID)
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
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState<WarehouseInboundDetailItem[]>([]);
  const [headerDate, setHeaderDate] = useState<string>("");

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<
    WarehouseInboundDetailItem | undefined
  >(undefined);

  // Fetch Data from API (คง Logic เดิมไว้ตามที่ขอ)
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // เรียก API โดยใช้ inboundId (GUID)
      const res = await warehouseService.getInboundDetail(inboundId);

      if (res.data.success && res.data.data) {
        setDetails(res.data.data.items);
        setHeaderDate(res.data.data.date);
      } else {
        console.error("API Error:", res.data.message);
      }
    } catch (error) {
      console.error("Error fetching details:", error);
    } finally {
      setLoading(false);
    }
  }, [inboundId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);
  // Calculate Grand Totals
  const grandTotals = useMemo(() => {
    let totalQty = 0;
    let totalPcs = 0;

    details.forEach((row) => {
      const slots = Array.isArray(row.slots) ? row.slots : [];
      let rowSum = 0;

      for (const slotVal of slots) {
        rowSum += Number(slotVal ?? 0);
      }

      totalQty += rowSum;
      totalPcs += rowSum * Number(row.qtyPerBox || 0);
    });

    return { qty: totalQty, pcs: totalPcs };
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
      // Construct Payload
      const payload: WarehouseInboundSaveRequest = {
        id: inboundId.includes("-") ? inboundId : undefined, // ถ้า ID เป็น GUID ให้ส่งไป ถ้าเป็น Date (สร้างใหม่) ไม่ต้องส่ง หรือจัดการตาม Logic ที่คุยกัน
        receiptDate: headerDate, // ใช้วันที่จาก Header
        items: [
          {
            // Map data from modal form to DTO item
            id: editingItem?.id, // ถ้าแก้ไข ส่ง ID ไปด้วย
            productCode: data.productCode,
            jobNo: data.jobNo,
            location: data.location,
            qtyPerBox: Number(data.qtyPerBox),
            slots: data.slots,
          },
        ],
        // หมายเหตุ: API SaveInboundAsync ของเราออกแบบมาให้รับ List ของ Items
        // แต่ Modal นี้เรา Add ทีละ Item เราอาจจะต้องดึง Items เดิมมาผสมด้วย หรือ
        // ถ้า Backend รองรับการ Add/Update ทีละ Item ก็จะง่ายกว่า (แต่ตามโค้ด Backend คือรับทั้งใบ)
      };

      // Call API
      await warehouseService.saveInbound(payload);

      // Refresh Data
      await fetchData();
      setShowModal(false);
    } catch (err) {
      console.error(err);
      alert("บันทึกไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* --- 1. HEADER --- */}
      <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
        <div className="flex items-center space-x-3">
          <span className="text-indigo-600 dark:text-indigo-400">
            <Database size={24} />
          </span>
          <h1 className="text-2xl font-black tracking-tight text-slate-800 uppercase dark:text-white">
            สินค้าส่งเข้าคลังประจำวันที่ :{" "}
            <span className="text-indigo-600 dark:text-indigo-400">
              {loading ? "Loading..." : formatDate(headerDate)}
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/warehouse")}
            className={`${btn.base} ${btn.md} ${btn.secondary} uppercase`}
          >
            <ChevronLeft size={16} /> <span>Back to list</span>
          </button>
          <button
            onClick={handleAddClick}
            className={`${btn.base} ${btn.md} ${btn.primary} uppercase`}
          >
            <Plus size={18} />
            <span>เพิ่มรายการสินค้า</span>
          </button>
        </div>
      </div>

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
                {Array.from({ length: 17 }, (_, i) => (
                  <th
                    key={i}
                    className="text-[10px w-10 border-l border-dashed border-gray-200 px-1 py-3 text-center font-bold text-gray-400 dark:border-gray-800"
                  >
                    {i + 1}
                  </th>
                ))}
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
                <th className={`${dt.thCenter} w-20`}>Tool</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {loading ? (
                <tr>
                  <td colSpan={26} className={dt.empty}>
                    Loading...
                  </td>
                </tr>
              ) : details.length === 0 ? (
                <tr>
                  <td colSpan={26} className={dt.empty}>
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
                      {Array.from({ length: 17 }).map((_, i) => {
                        const val = row.slots?.[i];
                        return (
                          <td
                            key={i}
                            className="border-l border-dashed border-gray-100 px-1 py-4 text-center text-xs font-bold text-slate-700 dark:border-gray-800 dark:text-gray-300"
                          >
                            {val || (
                              <span className="text-gray-200 dark:text-gray-800">
                                -
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td
                        className={`${dt.tdCenter} bg-indigo-50/30 font-black text-indigo-600 dark:bg-indigo-900/10`}
                      >
                        {rowSum}
                      </td>
                      <td className={`${dt.tdCenter} text-gray-400`}>-</td>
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
                          <button
                            onClick={() => handleEditClick(row)}
                            className={`${btn.icon} text-blue-400 hover:text-blue-600`}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            className={`${btn.icon} text-red-400 hover:text-red-600`}
                          >
                            <Trash2 size={14} />
                          </button>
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
                  <td colSpan={17}></td>
                  <td className="px-2 py-4 text-center text-base font-black text-indigo-700 dark:text-indigo-400">
                    {grandTotals.qty.toLocaleString()}
                  </td>
                  <td colSpan={2}></td>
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

      {/* --- ADD / EDIT MODAL COMPONENT --- */}
      {/* ใช้ conditional rendering แบบนี้ หรือใส่ key prop ก็ได้ */}
      {showModal && (
        <AddInboundItemModal
          key={editingItem ? editingItem.id : "new"} // Key สำคัญมาก! เปลี่ยน key = reset state
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
          initialData={
            editingItem
              ? {
                  productCode: editingItem.productCode,
                  jobNo: editingItem.jobNo,
                  location: editingItem.location,
                  qtyPerBox: editingItem.qtyPerBox,
                  slots: editingItem.slots,
                }
              : undefined
          }
          isEditing={!!editingItem}
        />
      )}
    </div>
  );
}
