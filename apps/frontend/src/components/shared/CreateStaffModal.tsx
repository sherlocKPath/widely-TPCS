"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { CloseIcon } from "@/icons";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import { staffService } from "@/services/staffService";
import { validateStaffName } from "@/lib/validationForm";
import type { StaffListItem, CreateStaffRequest } from "@/types/staff";
import type { ApiResponse } from "@/types/auth";
import { Users } from "lucide-react";
import { toast } from "sonner";

interface CreateStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (staff: StaffListItem) => void;
}

const EMPTY_FORM: CreateStaffRequest = {
  staffName: "",
  isActive: true,
};

export default function CreateStaffModal({ isOpen, onClose, onCreated }: CreateStaffModalProps) {
  const [formData, setFormData] = useState<CreateStaffRequest>(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [allStaff, setAllStaff] = useState<StaffListItem[]>([]);

  useEffect(() => {
    if (isOpen) {
      staffService.getAll().then((res) => {
        if (res.data.success && res.data.data) setAllStaff(res.data.data);
      }).catch(() => {});
    }
  }, [isOpen]);

  const handleClose = () => {
    setFormData(EMPTY_FORM);
    setError("");
    onClose();
  };

  const handleCreate = async () => {
    const nameErr = validateStaffName(formData.staffName);
    if (nameErr) {
      setError(nameErr);
      return;
    }
    const isDuplicate = allStaff.some(
      (s) => s.staffName.trim().toLowerCase() === formData.staffName.trim().toLowerCase()
    );
    if (isDuplicate) {
      setError("ชื่อพนักงานนี้มีอยู่ในระบบแล้ว");
      return;
    }
    try {
      setLoading(true);
      setError("");
      const res = await staffService.create(formData);
      if (res.data.success && res.data.data) {
        toast.success("เพิ่มพนักงานสำเร็จ");
        onCreated(res.data.data);
        setFormData(EMPTY_FORM);
        onClose();
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      const msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการบันทึกข้อมูล";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      showCloseButton={false}
      disableClickOutside={true}
      className="max-w-md"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
        <div className="flex items-center space-x-3">
          <Users />
          <h3 className="text-lg font-black tracking-tight uppercase">
            เพิ่มพนักงานใหม่
          </h3>
        </div>
        <button
          onClick={handleClose}
          className="rounded-full p-2 transition-colors hover:bg-white/20"
        >
          <CloseIcon />
        </button>
      </div>

      {/* Body */}
      <div className="space-y-5 p-8">
        <div className={form.field}>
          <label className={form.label}>ชื่อพนักงาน <span className="text-black-500">*</span></label>
          <Input
            type="text"
            value={formData.staffName}
            onChange={(e) => {
              const filtered = e.target.value.replace(/[^a-zA-Zก-๙\s]/g, "");
              setFormData({ ...formData, staffName: filtered });
            }}
            placeholder="ระบุชื่อพนักงาน"
            className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            autoFocus
          />
        </div>

        <div className={form.field}>
          <label className={form.label}>สถานะ</label>
          <div
            onClick={() =>
              setFormData({ ...formData, isActive: !formData.isActive })
            }
            className={`flex h-[42px] w-full cursor-pointer items-center justify-between rounded-xl border px-4 transition-all ${formData.isActive
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-slate-200 bg-slate-50 text-slate-500"
              }`}
          >
            <span className="text-sm font-bold">
              {formData.isActive ? "Active" : "In Active"}
            </span>
            <div
              className={`relative h-6 w-11 rounded-full transition-colors ${formData.isActive ? "bg-emerald-500" : "bg-slate-300"
                }`}
            >
              <span
                className={`absolute top-1 left-1 h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${formData.isActive ? "translate-x-5" : "translate-x-0"
                  }`}
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
            {error}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
        <button
          onClick={handleClose}
          className={`${btn.base} ${btn.md} ${btn.secondary} flex-1 uppercase`}
        >
          ยกเลิก
        </button>
        <button
          onClick={handleCreate}
          disabled={loading || !formData.staffName.trim()}
          className={`${btn.base} ${btn.md} ${btn.primary} flex-1 uppercase`}
        >
          <span>{loading ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</span>
        </button>
      </div>
    </Modal>
  );
}
