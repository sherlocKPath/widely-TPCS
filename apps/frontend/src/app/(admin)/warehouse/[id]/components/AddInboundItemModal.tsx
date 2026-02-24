"use client";

import React, { useState, useEffect } from "react";
import { Plus, Edit2, Save, X, ChevronsUpDown } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import { jobOrderService } from "@/services/jobOrderService";
import type { JobOrderItem } from "@/types/production";

// --- Import คอมโพเนนต์จาก shadcn/ui ---
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverPortal,
} from "@/components/ui/popover";
import ConfirmationModal from "./ConfirmationModal";

export interface InboundItemFormData {
  productCode: string;
  jobNo: string;
  jobOrderId: string;
  location: string;
  qtyPerBox: number | "";
  remainderQty: number | "";
  slots: (number | null)[];
}

interface AddInboundItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: InboundItemFormData) => void;
  initialData?: Partial<InboundItemFormData>;
  isEditing?: boolean;
  existingJobIds?: string[];
}

const emptyForm: InboundItemFormData = {
  productCode: "",
  jobNo: "",
  jobOrderId: "",
  location: "",
  qtyPerBox: "",
  remainderQty: "",
  slots: Array(17).fill(null),
};

const MOCK_LOCATIONS = ["A", "B", "C"];

export default function AddInboundItemModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  isEditing = false,
  existingJobIds = [],
}: AddInboundItemModalProps) {
  const [formData, setFormData] = useState<InboundItemFormData>(() => {
    if (initialData) {
      return {
        productCode: initialData.productCode ?? "",
        jobNo: initialData.jobNo ?? "",
        jobOrderId: initialData.jobOrderId ?? "",
        location: initialData.location ?? "",
        qtyPerBox:
          initialData.qtyPerBox === undefined || initialData.qtyPerBox === null
            ? ""
            : initialData.qtyPerBox,
        remainderQty:
          initialData.remainderQty === undefined || initialData.remainderQty === null
            ? ""
            : initialData.remainderQty,
        slots: initialData.slots
          ? [...initialData.slots]
          : Array(17).fill(null),
      };
    }
    return emptyForm;
  });

  // --- State สำหรับ Combobox ---
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [jobOrders, setJobOrders] = useState<JobOrderItem[]>([]);
  const [jobSearch, setJobSearch] = useState("");
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- Load Job Options พร้อม Debounce ---
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true; // Flag เพื่อป้องกันการอัปเดต state ใน component ที่ unmount ไปแล้ว

    // Debounce: รอ 500ms หลังจากผู้ใช้หยุดพิมพ์ก่อนจะยิง API
    const delayDebounceFn = setTimeout(() => {
      if (isMounted) {
        setIsLoadingJobs(true);
      }
      jobOrderService
        .getJobOrders({ search: jobSearch, pageSize: 20, status: "COMPLETED" }) // ส่งคำค้นหาและกรองเอาเฉพาะ COMPLETED
        .then((res) => {
          // [FIX-1] เพิ่ม isMounted check ก่อนอัปเดต state ของ jobOrders
          if (isMounted && res.data.success && res.data.data) {
            setJobOrders(res.data.data.items);
          }
        })
        .catch(console.error)
        .finally(() => {
          if (isMounted) {
            setIsLoadingJobs(false);
          }
        });
    }, 500);

    return () => {
      isMounted = false; // component ถูก unmount หรือ effect กำลังจะรันใหม่
      clearTimeout(delayDebounceFn);
    };
  }, [isOpen, jobSearch]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setError(null); // Clear error on change

    // Logic ของ jobNo ถูกย้ายไปจัดการใน Combobox แล้ว
    setFormData((prev) => ({
      ...prev,
      [name]:
        (name === "qtyPerBox" || name === "remainderQty") ? (value === "" ? "" : Number(value)) : value,
    }));
  };

  const handleSlotChange = (index: number, value: string) => {
    const updatedSlots = [...formData.slots];
    updatedSlots[index] = value === "" ? null : Number(value);
    setFormData((prev) => ({ ...prev, slots: updatedSlots }));
  };

  const handleSubmit = () => {
    // Validation
    if (!formData.jobOrderId) {
      setError("กรุณาเลือก Job No.");
      return;
    }

    if (!isEditing && existingJobIds.includes(formData.jobOrderId)) {
      setShowDuplicateWarning(true);
      return;
    }

    if (!formData.qtyPerBox || Number(formData.qtyPerBox) <= 0) {
      setError("กรุณาระบุจำนวนต่อกล่อง (Qty/Box) ให้ถูกต้อง");
      return;
    }

    onSave(formData);
  };

  const handleConfirmSubmit = () => {
    setShowDuplicateWarning(false);
    onSave(formData);
  };

  return (
    <>
      <Modal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={false}
      className="max-w-5xl"
    >
      {/* Modal Header */}
      <div className="bg-brand-500 flex items-center justify-between border-b border-slate-100 p-6 text-white">
        <div className="flex items-center space-x-3">
          {isEditing ? <Edit2 size={24} /> : <Plus size={24} />}
          <h3 className="text-lg font-black tracking-tight uppercase">
            {isEditing ? "แก้ไขรายการสินค้า" : "เพิ่มรายการสินค้าส่งเข้าคลัง"}
          </h3>
        </div>
        <button
          onClick={onClose}
          className="rounded-full p-2 transition-colors hover:bg-white/10"
        >
          <X size={24} />
        </button>
      </div>

      {/* Modal Body */}
      <div className="grid max-h-[80vh] grid-cols-1 gap-8 overflow-y-auto p-8 lg:grid-cols-12">
        {/* Error Alert */}
        {error && (
          <div className="col-span-full rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-600">
            {error}
          </div>
        )}

        {/* Left Column: Info */}
        <div className="space-y-5 border-r border-gray-100 pr-0 lg:col-span-4 lg:pr-8">
          {/* --- Job No. Combobox --- */}
          <div className={form.field}>
            <label className={form.label}>Job No.</label>
            <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={popoverOpen}
                  className="w-full justify-between font-normal text-slate-800"
                  disabled={isEditing}
                >
                  {formData.jobNo ? formData.jobNo : "เลือก Job Order..."}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverPortal>
                <PopoverContent className="w-75 p-0">
                  <Command>
                    <CommandInput
                      placeholder="ค้นหา Job No. หรือ รหัสสินค้า..."
                      value={jobSearch}
                      onValueChange={setJobSearch}
                    />
                    <CommandList>
                      {isLoadingJobs && (
                        <div className="p-2 text-center text-xs">
                          Loading...
                        </div>
                      )}
                      <CommandEmpty>ไม่พบข้อมูล</CommandEmpty>
                      <CommandGroup>
                        {jobOrders.map((job) => (
                          <CommandItem
                            key={job.jobNo}
                            value={job.jobNo}
                            onSelect={(currentValue: string) => {
                              const selectedJob = jobOrders.find(
                                (j) =>
                                  j.jobNo.trim().toLowerCase() ===
                                  currentValue.trim().toLowerCase(),
                              );
                              if (selectedJob) {
                                setError(null);
                                setFormData((prev) => ({
                                  ...prev,
                                  jobNo: selectedJob.jobNo,
                                  jobOrderId: selectedJob.id,
                                  productCode: selectedJob.productCode,
                                }));
                              }
                              setPopoverOpen(false);
                            }}
                          >
                            {job.jobNo}
                            <span className="ml-2 text-xs text-slate-400">
                              ({job.productCode})
                            </span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </PopoverPortal>
            </Popover>
          </div>

          {/* Product Code (Disabled) */}
          <div className={form.field}>
            <label className={form.label}>รหัสสินค้า</label>
            <input
              name="productCode"
              className={`${form.input} cursor-not-allowed bg-gray-100 text-gray-500`}
              placeholder="จะแสดงอัตโนมัติเมื่อเลือก Job No."
              value={formData.productCode}
              readOnly
              disabled
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Location Dropdown */}
            <div className={form.field}>
              <label className={form.label}>Location</label>
              <div className="relative">
                <select
                  name="location"
                  className={`${form.select} text-center`}
                  value={formData.location}
                  onChange={handleInputChange}
                >
                  <option value="" disabled>
                    -
                  </option>
                  {MOCK_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={form.field}>
              <label className={form.label}>Qty/Box</label>
              <input
                name="qtyPerBox"
                type="number"
                className={`${form.input} text-center`}
                placeholder="-"
                value={formData.qtyPerBox}
                onChange={handleInputChange}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* เศษ */}
            <div className={form.field}>
              <label className={form.label}>เศษ (Remainder Qty)</label>
              <input
                name="remainderQty"
                type="number"
                className={`${form.input} text-center`}
                placeholder="-"
                value={formData.remainderQty}
                onChange={handleInputChange}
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
                  value={formData.slots[i] ?? ""}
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
          onClick={onClose}
          className={`${btn.base} ${btn.md} ${btn.secondary} tracking-widest uppercase`}
        >
          ยกเลิก
        </button>
        <button
          onClick={handleSubmit}
          className={`${btn.base} ${btn.md} ${btn.primary} px-8 uppercase`}
        >
          <Save size={18} />
          <span>บันทึกข้อมูล</span>
        </button>
      </div>
    </Modal>

    {showDuplicateWarning && (
      <ConfirmationModal
        isOpen={showDuplicateWarning}
        onClose={() => setShowDuplicateWarning(false)}
        onConfirm={handleConfirmSubmit}
        title="พบรายการซ้ำ"
        message={`Job Order นี้มีอยู่ในรายการรับเข้านี้แล้ว คุณแน่ใจหรือไม่ว่าต้องการเพิ่มรายการซ้ำอีกครั้ง?`}
        confirmText="ยืนยันการเพิ่ม"
        cancelText="ยกเลิก"
        isLoading={false}
        variant="warning"
      />
    )}
    </>
  );
}
