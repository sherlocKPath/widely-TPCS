"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import { staffService } from "@/services/staffService";
import type { StaffListItem } from "@/types/staff";

interface AddStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (staff: { staffId: string; staffName: string }) => void;
  existingStaffIds: string[];
}

export default function AddStaffModal({ isOpen, onClose, onConfirm, existingStaffIds }: AddStaffModalProps) {
  const [staffList, setStaffList] = useState<StaffListItem[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<StaffListItem | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadStaff();
    } else {
      setSelectedStaff(null);
    }
  }, [isOpen]);

  const loadStaff = async () => {
    try {
      setIsLoading(true);
      const res = await staffService.getAll();
      if (res.data.success && res.data.data) {
        setStaffList(res.data.data.filter((s) => s.isActive && !existingStaffIds.includes(s.id)));
      }
    } catch {
      setStaffList([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = () => {
    if (!selectedStaff) return;
    onConfirm({
      staffId: selectedStaff.id,
      staffName: selectedStaff.staffName,
    });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-md">
      <div className="bg-brand-600 p-6 text-white">
        <div className="flex items-center gap-3">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM3 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 9.374 21c-2.331 0-4.512-.645-6.374-1.766Z" />
          </svg>
          <h3 className="text-lg font-bold">เพิ่มพนักงานผู้แกะสินค้า</h3>
        </div>
      </div>
      <div className="space-y-5 p-6">
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">เลือกพนักงาน *</label>
          {isLoading ? (
            <p className="py-4 text-center text-sm text-gray-400">กำลังโหลด...</p>
          ) : (
            <select
              value={selectedStaff?.id ?? ""}
              onChange={(e) => {
                const s = staffList.find((st) => st.id === e.target.value);
                setSelectedStaff(s ?? null);
              }}
              className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              <option value="">-- เลือกพนักงาน --</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.staffName}
                </option>
              ))}
            </select>
          )}
        </div>

        {staffList.length === 0 && !isLoading && (
          <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/20">
            <p className="text-xs font-bold text-amber-700 dark:text-amber-400">
              ไม่มีพนักงานที่สามารถเพิ่มได้ (อาจถูกเพิ่มไปแล้วทั้งหมด)
            </p>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-bold text-gray-600 transition hover:bg-gray-50 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selectedStaff}
            className="bg-brand-500 hover:bg-brand-600 flex-1 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md transition active:scale-95 disabled:opacity-50"
          >
            ยืนยันเพิ่มพนักงาน
          </button>
        </div>
      </div>
    </Modal>
  );
}
