"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Database,
  Plus,
  Edit2,
  Save,
  X,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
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

// Helper to format date if ID is a date string (YYYY-MM-DD only)
const formatDateTitle = (id: string) => {
  const decodedId = decodeURIComponent(id);
  // เช็คเฉพาะ format YYYY-MM-DD เท่านั้น (ไม่รับ UUID ที่มี - เช่นกัน)
  const isDateFormat = /^\d{4}-\d{2}-\d{2}$/.test(decodedId);
  if (isDateFormat) {
    const date = new Date(decodedId);
    if (!isNaN(date.getTime())) {
      return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    }
  }
  // ถ้าไม่ใช่ Date string อาจจะเป็น ID หรืออื่นๆ ให้แสดงไปก่อน หรือรอข้อมูลจริง
  return decodedId;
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
      const slots = Array.isArray(row.slots) ? row.slots : [];
      let rowSum = 0;

      for (const slotVal of slots) {
        rowSum += Number(slotVal || 0);
      }

      totalQty += rowSum;
      totalPcs += rowSum * Number(row.qtyPerBox || 0);
    });

    return { qty: totalQty, pcs: totalPcs };
  }, [details]);

  // Handle Save New Item (Mock)
  const handleSave = () => {
    console.log("Saving:", newDetail);
    setShowModal(false);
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
      <div className="sticky top-0 z-30 border-b border-slate-200 bg-white px-8 py-5 shadow-sm dark:bg-slate-900 -mx-4 md:-mx-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="rounded-xl bg-indigo-600 p-2 text-white shadow-lg shadow-indigo-200">
              <Database size={20} />
            </div>
            <div>
              <h1 className="text-xl font-black leading-none tracking-tight text-slate-800 dark:text-white">
                สินค้าส่งเข้าคลังประจำวันที่ :{" "}
                <span className="text-indigo-700">
                  {formatDateTitle(inboundId)}
                </span>
              </h1>
              <p className="mt-1 text-[10px] font-bold italic tracking-widest text-slate-400">
                Daily Warehouse Inbound Transaction Record
              </p>
            </div>
          </div>

          <button
            onClick={() => router.push("/warehouse")}
            className="flex items-center space-x-2 rounded-xl border border-slate-200 bg-white px-6 py-2 text-[11px] font-bold tracking-widest text-slate-600 shadow-sm uppercase hover:bg-slate-50 active:scale-95"
          >
            <ChevronLeft size={16} />
            <span>Back To List</span>
          </button>
        </div>
      </div>
      <div className="p-4 md:p-6 ">
        {/* Right Side: Buttons */}
        <div className="flex justify-end">
          <button
            onClick={() => setShowModal(true)}
            className={`${btn.base} ${btn.md} ${btn.primary} uppercase`}
          >
            <Plus size={18} />
            <span>เพิ่มรายการสินค้า</span>
          </button>
        </div>

        {/* --- 2. TABLE CONTENT --- */}
        <div className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-2xl m-4 md:m-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-300 border-collapse text-left">
              <thead className="border-b border-slate-300 bg-[#f1f3f5] font-bold">
                <tr className="divide-x divide-slate-200 text-slate-600">
                  <th className="w-16 px-3 py-4 text-center text-[10px] uppercase">
                    ลำดับที่
                  </th>
                  <th className="w-48 px-4 py-4 text-[10px] uppercase">
                    รหัสสินค้า
                  </th>
                  <th className="w-28 px-4 py-4 text-center text-[10px]">
                    Job No.
                  </th>
                  <th className="w-20 px-4 py-4 text-center text-[10px] uppercase">
                    ที่จัดเก็บ
                  </th>
                  {Array.from({ length: 17 }, (_, i) => (
                    <th
                      key={i}
                      className="w-10 p-1 text-center text-[9px] uppercase"
                    >
                      {i + 1}
                    </th>
                  ))}
                  <th className="w-24 px-4 py-4 text-center text-[10px] uppercase">
                    รวมยอด
                  </th>
                  <th className="w-16 px-4 py-4 text-center text-[10px] uppercase">
                    เศษ
                  </th>
                  <th className="w-24 px-4 py-4 text-center text-[10px] uppercase">
                    ชิ้น/กล่อง
                  </th>
                  <th className="w-32 border-l-2 border-blue-200 bg-blue-50/30 px-4 py-4 text-center text-[10px] font-black text-blue-800 uppercase">
                    จำนวนชิ้น
                  </th>
                  <th className="w-20 px-4 py-4 text-center text-[10px]">
                    Tool
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm font-bold">
                {loading ? (
                  <tr>
                    <td colSpan={26} className="py-12 text-center text-slate-400">
                      Loading...
                    </td>
                  </tr>
                ) : details.length === 0 ? (
                  <tr>
                    <td colSpan={26} className="py-12 text-center text-slate-400">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  details.map((row, idx) => {
                    const slots = row.slots || [];
                    const rowSum: number = slots.reduce((a, b) => (a ?? 0) + (Number(b) || 0), 0) as number;
                    const rowTotalPcs = rowSum * (row.qtyPerBox || 0);
                    return (
                      <tr
                        key={row.id}
                        className="divide-x divide-slate-100 transition-colors hover:bg-blue-50/20"
                      >
                        <td className="px-3 py-4 text-center font-medium text-slate-400">
                          #{idx + 1}
                        </td>
                        <td className="px-4 py-4 text-slate-700">
                          {row.productCode}
                        </td>
                        <td className="px-4 py-4 text-center text-blue-700">
                          {row.jobNo}
                        </td>
                        <td className="px-4 py-4 text-center text-slate-500">
                          {row.location}
                        </td>
                        {Array.from({ length: 17 }).map((_, i) => {
                          const val = row.slots?.[i];
                          return (
                            <td
                              key={i}
                              className={`p-1 text-center text-xs ${val ? "text-slate-800" : "text-slate-300"}`}
                            >
                              {val || "-"}
                            </td>
                          );
                        })}
                        <td className="bg-indigo-50/30 px-4 py-4 text-center font-black text-indigo-700">
                          {rowSum}
                        </td>
                        <td className="px-4 py-4 text-center text-slate-400">
                          -
                        </td>
                        <td className="px-4 py-4 text-center text-slate-600">
                          {row.qtyPerBox}
                        </td>
                        <td className="border-l-2 border-blue-100 bg-blue-50/50 px-4 py-4 text-center font-black text-blue-800">
                          {rowTotalPcs.toLocaleString()}
                        </td>
                        <td className="px-4 py-4 text-center">
                          <button className="p-2 text-slate-400 transition-colors active:scale-90 hover:text-blue-600">
                            <Edit2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {/* Table Footer (Grand Total) */}
              {!loading && details.length > 0 && (
                <tfoot className="border-t-2 border-slate-300 bg-slate-50 font-black dark:border-gray-700 dark:bg-gray-800">
                  <tr className="divide-x divide-slate-200">
                    <td
                      colSpan={4}
                      className="px-8 py-5 text-right text-[11px] tracking-widest text-slate-500 uppercase dark:text-slate-400"
                    >
                      รวมทั้งหมดประจำวัน
                    </td>
                    <td colSpan={17} className="bg-slate-100/50"></td>
                    <td className="px-4 py-5 text-center text-base text-indigo-700">
                      {grandTotals.qty.toLocaleString()}
                    </td>
                    <td className="bg-slate-50"></td>
                    <td className="bg-slate-50"></td>
                    <td className="bg-blue-100/50 px-4 py-5 text-center text-lg text-blue-900 dark:bg-blue-900/30 dark:text-blue-300">
                      {grandTotals.pcs.toLocaleString()}
                    </td>
                    <td className="bg-slate-50"></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        {/* --- 3. PAGINATION --- */}
        <div className="mt-6 flex items-center justify-between px-4 font-bold">
          <p className="text-[10px] font-black tracking-widest text-slate-400 uppercase">
            Total {details.length} Products Entry
          </p>
          <div className="flex space-x-1">
            <button className="rounded-lg border border-slate-200 bg-white p-2 disabled:opacity-30">
              <ChevronLeft size={16} />
            </button>
            <button className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-xs font-black text-white shadow-lg">
              1
            </button>
            <button className="rounded-lg border border-slate-200 bg-white p-2 disabled:opacity-30">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* --- 4. MODAL (ADD NEW ITEM) --- */}
        <Modal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          showCloseButton={false}
          className="max-w-4xl"
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between bg-brand-500 p-6 text-white">
            <div className="flex items-center space-x-3">
              <Plus className="rounded-lg bg-white/20 p-1.5" />
              <h3 className="font-black tracking-tight uppercase">
                เพิ่มรายการสินค้าส่งเข้าคลัง
              </h3>
            </div>
            <button
              onClick={() => setShowModal(false)}
              className="rounded-full p-2 transition-colors hover:bg-white/20"
            >
              <X size={24} />
            </button>
          </div>

          {/* Modal Body */}
          <div className="grid max-h-[70vh] grid-cols-1 gap-8 overflow-y-auto p-10 md:grid-cols-2">
            {/* Left Column: Info */}
            <div className="space-y-5">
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
              <div className="grid grid-cols-2 gap-4">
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
                <div className={form.field}>
                  <label className={form.label}>ที่จัดเก็บ</label>
                  <input
                    className={`${form.input} text-center`}
                    placeholder="A"
                    value={newDetail.location}
                    onChange={(e) =>
                      setNewDetail({ ...newDetail, location: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className={form.field}>
                <label className={form.label}>จำนวนชิ้นต่อกล่อง</label>
                <input
                  type="number"
                  className={form.input}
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

            {/* Right Column: Slots 1-17 */}
            <div className="space-y-4">
              <h4 className="border-b pb-2 text-[10px] font-black tracking-widest text-slate-400 uppercase">
                ข้อมูลรายช่อง (1-17)
              </h4>
              <div className="grid grid-cols-4 gap-3 lg:grid-cols-6">
                {Array.from({ length: 17 }, (_, i) => (
                  <div key={i} className="space-y-1">
                    <label className="ml-1 block text-[9px] font-black text-slate-300 uppercase">
                      ช่อง {i + 1}
                    </label>
                    <input
                      type="number"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-center text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500"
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
          <div className="flex justify-end space-x-4 border-t bg-slate-50 p-8 dark:bg-gray-800">
            <button
              onClick={() => setShowModal(false)}
              className="px-8 py-3 font-black tracking-widest text-slate-400 uppercase transition-colors hover:text-slate-600"
            >
              ยกเลิก
            </button>
            <button
              onClick={handleSave}
              className="flex items-center space-x-2 rounded-2xl border-b-4 border-blue-900 bg-brand-500 px-10 py-3 font-black text-white shadow-xl active:scale-95"
            >
              <Save size={18} />
              <span>ยืนยันบันทึกข้อมูล</span>
            </button>
          </div>
        </Modal>
      </div>
    </div>
  );
}
