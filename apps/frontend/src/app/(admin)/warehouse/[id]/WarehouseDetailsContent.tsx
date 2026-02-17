"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Database,
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";

// สมมติ Interface ข้อมูล (ปรับตาม API จริงภายหลัง)
interface InboundDetailItem {
  id: string | number;
  productCode: string;
  jobNo: string;
  location: string;
  slots: (number | null)[]; // Array of 17 slots
  qtyPerBox: number;
}

// Props
interface WarehouseDetailsContentProps {
  inboundId: string; // อาจจะเป็น Date String หรือ ID ของ GoodsReceipt
}

// Helper to format date if ID is a date string
const formatDateTitle = (id: string) => {
  // ลองเช็คว่าเป็นวันที่หรือไม่
  const date = new Date(id);
  if (!isNaN(date.getTime()) && id.includes("-")) {
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }
  return id; // ถ้าไม่ใช่วันที่ ให้แสดง ID เดิม
};

export default function WarehouseDetailsContent({
  inboundId,
}: WarehouseDetailsContentProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState<InboundDetailItem[]>([]);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [newDetail, setNewDetail] = useState<Partial<InboundDetailItem>>({
    productCode: "",
    jobNo: "",
    location: "",
    qtyPerBox: 0,
    slots: Array(17).fill(null),
  });

  // Mock Fetch Data (แทนที่ด้วย API Call จริง)
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 800));

      // Mock Data
      setDetails([
        {
          id: 1,
          productCode: "TB-0000PL17-00 ถาด",
          jobNo: "104/0868",
          location: "A",
          slots: [
            20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 252,
          ],
          qtyPerBox: 140,
        },
        // เพิ่มข้อมูลตัวอย่างได้
      ]);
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
        // ใช้ logic เดียวกับใน map ด้านล่าง เพื่อความชัวร์และง่ายต่อการอ่าน
        const slots = Array.isArray(row.slots) ? row.slots : [];
        let rowSum = 0;
        
        for (const slotVal of slots) {
            rowSum += Number(slotVal || 0); // แปลงเป็น Number เสมอกันเหนียว
        }

        totalQty += rowSum;
        totalPcs += rowSum * Number(row.qtyPerBox || 0);
    });

    return { qty: totalQty, pcs: totalPcs };
  }, [details]);

  // Handle Save New Item (Mock)
  const handleSave = () => {
    // Add logic to save to API here
    console.log("Saving:", newDetail);
    setShowModal(false);
    // fetchData(); // Refresh data
  };

  // Handle Input Change for Modal
  const handleSlotChange = (index: number, value: string) => {
    const updatedSlots = [...(newDetail.slots || [])];
    updatedSlots[index] = value ? Number(value) : null;
    setNewDetail({ ...newDetail, slots: updatedSlots });
  };

  return (
    <div className="space-y-6">
      {/* --- 1. HEADER --- */}
      <div className="flex flex-col items-start justify-between gap-4 border-b border-gray-200 pb-6 md:flex-row md:items-center dark:border-gray-800">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push("/warehouse")}
            className="rounded-xl border border-gray-200 bg-white p-3 text-gray-600 shadow-sm transition-all hover:bg-gray-50 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <div className="flex items-center space-x-3">
              <span className="text-indigo-600 dark:text-indigo-400">
                <Database size={24} />
              </span>
              <h1 className="text-2xl font-black tracking-tight text-slate-800 uppercase dark:text-white">
                สินค้าส่งเข้าคลังประจำวันที่ :{" "}
                <span className="text-indigo-600 dark:text-indigo-400">
                  {formatDateTitle(inboundId)}
                </span>
              </h1>
            </div>
            {/* <p className="mt-1 text-sm font-bold uppercase tracking-widest text-slate-400">
                    Daily Warehouse Inbound Transaction Record
                </p> */}
          </div>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className={`${btn.base} ${btn.md} ${btn.primary} uppercase`}
        >
          <Plus size={18} />
          <span>เพิ่มรายการสินค้า</span>
        </button>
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
                    className="w-10 border-l border-dashed border-gray-200 px-1 py-3 text-center text-[10px] font-bold text-gray-400 dark:border-gray-800"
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
                  // แก้ไขตรงนี้: ใช้ Array.from(length: 17) แทน row.slots.map เพื่อความปลอดภัย
                  const slots = row.slots || [];
                  const rowSum: number = slots.reduce((a, b) => (a ?? 0) + (Number(b) || 0), 0) as number;
                  const rowTotalPcs = rowSum * (row.qtyPerBox || 0);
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
                        {row.location}
                      </td>
                      {/* แก้ไขตรงนี้: ใช้ Array.from(length: 17) แทน row.slots.map เพื่อความปลอดภัย */}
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
                            className={`${btn.icon} text-slate-400 hover:text-blue-600`}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            className={`${btn.icon} text-slate-400 hover:text-red-600`}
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

      {/* --- 3. MODAL (ADD NEW ITEM) --- */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        showCloseButton={false}
        className="max-w-5xl" // Modal ขนาดใหญ่
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Plus />
            <h3 className="text-lg font-black tracking-tight uppercase">
              เพิ่มรายการสินค้าส่งเข้าคลัง
            </h3>
          </div>
          <button
            onClick={() => setShowModal(false)}
            className="rounded-full p-2 transition-colors hover:menu-dropdown-badge-active"
          >
            <X size={24} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="grid max-h-[80vh] grid-cols-1 gap-8 overflow-y-auto p-8 lg:grid-cols-12">
          {/* Left Column: Info */}
          <div className="space-y-5 border-r border-gray-100 pr-0 lg:col-span-4 lg:pr-8">
            <div className={form.field}>
              <label className={form.label}>รหัสสินค้า</label>
              <input
                className={form.input}
                placeholder="ระบุรหัสสินค้า"
                value={newDetail.productCode}
                onChange={(e) =>
                  setNewDetail({ ...newDetail, productCode: e.target.value })
                }
              />
            </div>
            <div className={form.field}>
              <label className={form.label}>Job No.</label>
              <input
                className={form.input}
                placeholder="104/0868"
                value={newDetail.jobNo}
                onChange={(e) =>
                  setNewDetail({ ...newDetail, jobNo: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className={form.field}>
                <label className={form.label}>Location</label>
                <input
                  className={`${form.input} text-center`}
                  placeholder="A"
                  value={newDetail.location}
                  onChange={(e) =>
                    setNewDetail({ ...newDetail, location: e.target.value })
                  }
                />
              </div>
              <div className={form.field}>
                <label className={form.label}>Qty/Box</label>
                <input
                  type="number"
                  className={`${form.input} text-center`}
                  placeholder="140"
                  value={newDetail.qtyPerBox || ""}
                  onChange={(e) =>
                    setNewDetail({
                      ...newDetail,
                      qtyPerBox: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>
          </div>

          {/* Right Column: Slots 1-17 */}
          <div className="lg:col-span-8">
            <h4 className="mb-4 border-b pb-2 text-xs font-black tracking-widest text-slate-400 uppercase">
              ข้อมูลรายช่อง (Slots 1-17)
            </h4>
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
              {Array.from({ length: 17 }, (_, i) => (
                <div key={i} className="space-y-1">
                  <label className="block text-center text-[10px] font-bold text-slate-400 uppercase">
                    Slot {i + 1}
                  </label>
                  <input
                    type="number"
                    className={`${form.input} px-1 py-2 text-center text-sm`}
                    placeholder="-"
                    value={newDetail.slots?.[i] ?? ""}
                    onChange={(e) => handleSlotChange(i, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
          <button
            onClick={() => setShowModal(false)}
            className={`${btn.base} ${btn.md} ${btn.secondary} tracking-widest uppercase`}
          >
            ยกเลิก
          </button>
          <button
            onClick={handleSave}
            className={`${btn.base} ${btn.md} ${btn.primary} px-8 uppercase`}
          >
            <Save size={18} />
            <span>บันทึกข้อมูล</span>
          </button>
        </div>
      </Modal>
    </div>
  );
}
