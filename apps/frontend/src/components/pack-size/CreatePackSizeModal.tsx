"use client";

import React, { useState } from "react";
import { Package, X, Info } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import { packSizeService } from "@/services/packSizeService";
import type { CreatePackSizeRequest } from "@/types/packSize";
import type { ApiResponse } from "@/types/auth";
import { toast } from "sonner";
import { validatePackSizeCode } from "@/lib/validationForm";



interface CreatePackSizeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (newPackSize: {
    id: string;
    packSizeCode: string;
    amount: number;
    packAmount: number;
  }) => void;
  productCode: string;
}

const EMPTY_FORM: Omit<CreatePackSizeRequest, "productCode"> = {
  packSizeCode: "",
  packSizeDesc: "",
  amount: null,
  packAmount: null,
};

export default function CreatePackSizeModal({
  isOpen,
  onClose,
  onCreated,
  productCode,
}: CreatePackSizeModalProps) {
  const [formState, setFormState] =
    useState<Omit<CreatePackSizeRequest, "productCode">>(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleClose = () => {
    setFormState(EMPTY_FORM);
    setError("");
    onClose();
  };

  const handleCreate = async () => {
    // Validate pack size code
    const codeErr = validatePackSizeCode(formState.packSizeCode);
    if (codeErr) {
      setError(codeErr);
      return;
    }

    // Validate amount
    if (formState.amount == null || formState.amount <= 0) {
      setError("กรุณากรอกจำนวนชิ้นต่อแพ็ค (แกะ)");
      return;
    }

    // Validate packAmount
    if (formState.packAmount == null || formState.packAmount <= 0) {
      setError("กรุณากรอกจำนวนชิ้นต่อแพ็ค (เข้าคลัง)");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const res = await packSizeService.create({
        productCode,
        packSizeCode: formState.packSizeCode,
        packSizeDesc: formState.packSizeDesc,
        amount: formState.amount,
        packAmount: formState.packAmount,
      });
      if (res.data.success && res.data.data) {
        toast.success("เพิ่ม Pack Size สำเร็จ");
        const created = res.data.data;
        onCreated({
          id: created.id,
          packSizeCode: created.packSizeCode ?? formState.packSizeCode,
          amount: created.amount ?? formState.amount,
          packAmount: created.packAmount ?? formState.packAmount,
        });
        setFormState(EMPTY_FORM);
        setError("");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      const msg =
        axiosErr.response?.data?.message ||
        "เกิดข้อผิดพลาดในการบันทึกข้อมูล";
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
      className="max-w-lg"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
        <div className="flex items-center space-x-3">
          <Package className="h-5 w-5" />
          <h3 className="text-lg font-black tracking-tight">
            เพิ่ม Pack Size ใหม่
          </h3>
        </div>
        <button
          onClick={handleClose}
          className="rounded-full p-2 transition-colors hover:bg-white/20"
        >
          <X size={20} />
        </button>
      </div>

      {/* Body */}
      <div className="space-y-5 p-8">
        {/* Product Code — read-only */}
        <div className={form.field}>
          <label className={form.label}>รหัสสินค้า (Product Code)</label>
          <input
            type="text"
            value={productCode}
            disabled
            className={`${form.input} cursor-not-allowed opacity-60`}
          />
        </div>

        <div className={form.field}>
          <label className={form.label}>รหัส Pack Size <span className="text-black-500">*</span></label>
          <input
            type="text"
            value={formState.packSizeCode}
            onChange={(e) => {
              const filtered = e.target.value.toUpperCase().replace(/[^A-Z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/ ?]/g, "");
              setFormState({ ...formState, packSizeCode: filtered });
              setError("");
            }}
            placeholder="ตัวอย่าง : 12-PKG"
            className={form.input}
            autoFocus
          />
          <div className="mt-1.5 flex items-center gap-1.5 text-blue-500 dark:text-blue-400">
            <Info className="h-4 w-4 shrink-0" />
            <span className="text-[11px] font-medium sm:text-xs">
              อนุญาตเฉพาะตัวอักษรภาษาอังกฤษพิมพ์ใหญ่ ตัวเลข และเครื่องหมายพิเศษ
            </span>
          </div>
        </div>

        <div className={form.field}>
          <label className={form.label}>คำอธิบาย Pack Size</label>
          <input
            type="text"
            value={formState.packSizeDesc}
            onChange={(e) =>
              setFormState({ ...formState, packSizeDesc: e.target.value })
            }
            placeholder="ตัวอย่าง : กล่อง 500ml 12ชิ้น/แพ็ค"
            className={form.input}
          />
        </div>

        <div className={form.field}>
          <label className={form.label}>จำนวนชิ้น/แพ็ค <span className="text-black-500">*</span> (แกะ)</label>
          <input
            type="number"
            min={1}
            value={formState.amount ?? ""}
            onChange={(e) => {
              setFormState({
                ...formState,
                amount: e.target.value ? parseInt(e.target.value) : null,
              });
              setError("");
            }}
            placeholder="ตัวอย่าง : 12"
            className={form.input}
          />
        </div>

        <div className={form.field}>
          <label className={form.label}>จำนวนชิ้น/แพ็ค <span className="text-black-500">*</span> (เข้าคลัง)</label>
          <input
            type="number"
            min={1}
            value={formState.packAmount ?? ""}
            onChange={(e) => {
              setFormState({
                ...formState,
                packAmount: e.target.value ? parseInt(e.target.value) : null,
              });
              setError("");
            }}
            placeholder="ตัวอย่าง : 12"
            className={form.input}
          />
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
          disabled={
            loading ||
            !formState.packSizeCode.trim() ||
            formState.amount == null ||
            formState.amount <= 0 ||
            formState.packAmount == null ||
            formState.packAmount <= 0
          }
          className={`${btn.base} ${btn.md} ${btn.primary} flex-1 uppercase`}
        >
          <span>{loading ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</span>
        </button>
      </div>
    </Modal>
  );
}
