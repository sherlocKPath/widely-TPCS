"use client";

import React, { useState, useEffect } from "react";
import { ClipboardList, X } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { materialService } from "@/services/materialService";
import type { MaterialRequisitionItemDto } from "@/types/production";

interface MaterialListModalProps {
  jobOrderId: string;
  jobNo: string;
  onClose: () => void;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "-";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "-";
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export default function MaterialListModal({
  jobOrderId,
  jobNo,
  onClose,
}: MaterialListModalProps) {
  const [items, setItems] = useState<MaterialRequisitionItemDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!jobOrderId) return;
    setIsLoading(true);
    materialService
      .getDetail(jobOrderId)
      .then((res) => {
        if (res.data.success && res.data.data) {
          setItems(res.data.data.items);
        }
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [jobOrderId]);

  return (
    <Modal
      isOpen
      onClose={onClose}
      showCloseButton={false}
      className="max-w-4xl border-none !p-0"
    >
      {/* Header */}
      <div className="flex items-center justify-between rounded-t-[20px] border-b border-slate-50 bg-gray-900 p-6 text-white">
        <div className="flex items-center space-x-3">
          <ClipboardList size={22} />
          <div>
            <h3 className="text-lg font-black uppercase tracking-tight">
              รายการเบิกวัตถุดิบ
            </h3>
            <p className="text-xs font-medium text-gray-400">
              Job No: {jobNo}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-800 hover:text-white"
        >
          <X size={20} />
        </button>
      </div>

      {/* Body */}
      <div className="p-6">
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800/50">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-gray-900 text-white dark:bg-gray-950">
              <tr>
                <th className="w-20 px-6 py-2.5 text-center font-black uppercase">
                  ลำดับที่
                </th>
                <th className="px-6 py-2.5 font-black uppercase">
                  รหัสวัตถุดิบ
                </th>
                <th className="px-6 py-2.5 font-black">Lot No.</th>
                <th className="px-6 py-2.5 text-center font-black uppercase">
                  วันที่ผลิตวัตถุดิบ
                </th>
                <th className="px-6 py-2.5 text-center font-black uppercase">
                  จำนวน (ม้วน)
                </th>
                <th className="px-6 py-2.5 font-black uppercase">หมายเหตุ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium italic text-gray-600 dark:divide-gray-700 dark:text-gray-300">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-gray-400 not-italic"
                  >
                    กำลังโหลดข้อมูล...
                  </td>
                </tr>
              ) : items.length > 0 ? (
                items.map((item, idx) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/30"
                  >
                    <td className="px-6 py-3 text-center font-bold text-gray-400 dark:text-gray-500">
                      {idx + 1}
                    </td>
                    <td className="px-6 py-3 font-bold text-gray-800 dark:text-white/90">
                      {item.materialCode ?? "-"}
                    </td>
                    <td className="px-6 py-3">{item.lotNo ?? "-"}</td>
                    <td className="px-6 py-3 text-center">
                      {formatDate(item.productionDate)}
                    </td>
                    <td className="px-6 py-3 text-center font-black text-orange-600 dark:text-orange-400">
                      {item.amount ?? 0}
                    </td>
                    <td className="max-w-[200px] truncate px-6 py-3">
                      {item.remark || "-"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-gray-400 not-italic"
                  >
                    ยังไม่มีรายการเบิกวัตถุดิบ
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-end rounded-b-[20px] border-t bg-slate-50 px-6 py-4">
        <button
          onClick={onClose}
          className="rounded-lg bg-gray-100 px-6 py-2 text-sm font-bold text-gray-700 transition hover:bg-gray-200 active:scale-95"
        >
          ปิด
        </button>
      </div>
    </Modal>
  );
}
