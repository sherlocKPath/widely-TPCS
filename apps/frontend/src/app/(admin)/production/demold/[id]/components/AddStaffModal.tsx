"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { staffService } from "@/services/staffService";
import { btn } from "@/styles/button";
import type { StaffListItem } from "@/types/staff";
import { Plus, X, UserPlus } from "lucide-react";
import CreateStaffModal from "@/components/shared/CreateStaffModal";

interface AddStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (staff: { staffId: string; staffName: string }) => void;
  existingStaffIds: string[];
}

export default function AddStaffModal({ isOpen, onClose, onConfirm, existingStaffIds }: AddStaffModalProps) {
  const [staffList, setStaffList] = useState<StaffListItem[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateStaffModal, setShowCreateStaffModal] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadStaff();
    } else {
      setSelectedStaffId("");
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
    const staff = staffList.find((s) => s.id === selectedStaffId);
    if (!staff) return;
    onConfirm({
      staffId: staff.id,
      staffName: staff.staffName,
    });
    onClose();
  };

  const handleStaffCreated = (newStaff: StaffListItem) => {
    setStaffList((prev) => [...prev, newStaff]);
    setSelectedStaffId(newStaff.id);
    setShowCreateStaffModal(false);
  };

  return (
    <>
      <Modal 
        isOpen={isOpen} 
        onClose={onClose} 
        showCloseButton={false}
        disableClickOutside={true}
        className="max-w-md"
      >
        {/* Header */}
        <div className="bg-brand-500 flex items-center justify-between border-b border-white/10 p-6 text-white dark:border-gray-800">
          <div className="flex items-center space-x-3">
            <UserPlus className="h-5 w-5" />
            <h3 className="text-lg font-black tracking-tight uppercase">
              เพิ่มพนักงานผู้แกะสินค้า
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 transition-colors hover:bg-white/10"
          >
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-8">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">เลือกพนักงาน <span className="text-black-500">*</span></label>
              <button
                type="button"
                onClick={() => setShowCreateStaffModal(true)}
                className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-500 text-white transition-all hover:bg-brand-600 active:scale-90"
                title="เพิ่มพนักงานใหม่"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
            {isLoading ? (
              <p className="py-4 text-center text-sm text-gray-400">กำลังโหลด...</p>
            ) : (
              <Select value={selectedStaffId} onValueChange={setSelectedStaffId}>
                <SelectTrigger className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white">
                  <SelectValue placeholder="-- เลือกพนักงาน --" />
                </SelectTrigger>
                <SelectContent>
                  {staffList.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.staffName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {staffList.length === 0 && !isLoading && (
            <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/20">
              <p className="text-xs font-bold text-amber-700 dark:text-amber-400">
                ไม่มีพนักงานที่สามารถเพิ่มได้ (อาจถูกเพิ่มไปแล้วทั้งหมด)
              </p>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="flex space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
          <button
            type="button"
            onClick={onClose}
            className={`${btn.base} ${btn.md} ${btn.secondary} flex-1 uppercase`}
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selectedStaffId}
            className={`${btn.base} ${btn.md} ${btn.primary} flex-1 uppercase`}
          >
            ยืนยันเพิ่มพนักงาน
          </button>
        </div>
      </Modal>

      <CreateStaffModal
        isOpen={showCreateStaffModal}
        onClose={() => setShowCreateStaffModal(false)}
        onCreated={handleStaffCreated}
      />
    </>
  );
}
