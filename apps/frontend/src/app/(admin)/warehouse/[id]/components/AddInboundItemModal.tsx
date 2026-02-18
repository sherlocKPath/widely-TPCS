"use client";

import React, { useState, useEffect } from "react";
import { Plus, Edit2, Save, X, ChevronDown } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import { jobOrderService } from "@/services/jobOrderService";
import type { JobOrderItem } from "@/types/production";

export interface InboundItemFormData {
  productCode: string;
  jobNo: string;
  location: string;
  qtyPerBox: number | "";
  slots: (number | null)[];
}

interface AddInboundItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: InboundItemFormData) => void;
  initialData?: Partial<InboundItemFormData>;
  isEditing?: boolean;
}

const emptyForm: InboundItemFormData = {
  productCode: "",
  jobNo: "",
  location: "",
  qtyPerBox: "",
  slots: Array(17).fill(null),
};

const MOCK_LOCATIONS = ["A", "B", "C"];

export default function AddInboundItemModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  isEditing = false,
}: AddInboundItemModalProps) {
  const [formData, setFormData] = useState<InboundItemFormData>(() => {
    if (initialData) {
      return {
        productCode: initialData.productCode ?? "",
        jobNo: initialData.jobNo ?? "",
        location: initialData.location ?? "",
        qtyPerBox:
          initialData.qtyPerBox === undefined || initialData.qtyPerBox === null
            ? ""
            : initialData.qtyPerBox,
        slots: initialData.slots
          ? [...initialData.slots]
          : Array(17).fill(null),
      };
    }
    return emptyForm;
  });
  const [jobOrders, setJobOrders] = useState<JobOrderItem[]>([]);
  const [error, setError] = useState<string | null>(null); // State สำหรับ Error

  // Load Job Options
  useEffect(() => {
    if (isOpen) {
      jobOrderService
        .getJobOrders()
        .then((res) => {
          if (res.data.success && res.data.data) {
            setJobOrders(res.data.data.items);
          }
        })
        .catch(console.error);
    }
  }, [isOpen]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setError(null); // Clear error on change

    if (name === "jobNo") {
      const selectedJob = jobOrders.find((j) => j.jobNo === value);
      setFormData((prev) => ({
        ...prev,
        jobNo: value,
        productCode: selectedJob ? selectedJob.productCode : "",
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]:
          name === "qtyPerBox" ? (value === "" ? "" : Number(value)) : value,
      }));
    }
  };

  const handleSlotChange = (index: number, value: string) => {
    const updatedSlots = [...formData.slots];
    updatedSlots[index] = value === "" ? null : Number(value);
    setFormData((prev) => ({ ...prev, slots: updatedSlots }));
  };

  const handleSubmit = () => {
    // Validation
    if (!formData.jobNo) {
      setError("กรุณาเลือก Job No.");
      return;
    }
    if (!formData.qtyPerBox || Number(formData.qtyPerBox) <= 0) {
      setError("กรุณาระบุจำนวนต่อกล่อง (Qty/Box) ให้ถูกต้อง");
      return;
    }

    onSave(formData);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={false}
      className="max-w-5xl"
    >
      {/* Modal Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
        <div className="flex items-center space-x-3">
          {isEditing ? <Edit2 size={24} /> : <Plus size={24} />}
          <h3 className="text-lg font-black tracking-tight uppercase">
            {isEditing ? "แก้ไขรายการสินค้า" : "เพิ่มรายการสินค้าส่งเข้าคลัง"}
          </h3>
        </div>
        <button
          onClick={onClose}
          className="hover:menu-dropdown-badge-active rounded-full p-2 transition-colors"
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
          {/* Job No. Dropdown */}
          <div className={form.field}>
            <label className={form.label}>Job No.</label>
            <div className="relative">
              <select
                name="jobNo"
                className={form.select}
                value={formData.jobNo}
                onChange={handleInputChange}
                disabled={isEditing}
              >
                <option value="" disabled>เลือก Job Order</option>
                {jobOrders.map((job) => (
                  <option key={job.jobNo} value={job.jobNo}>
                    {job.jobNo} ({job.productCode})
                  </option>
                ))}
              </select>
              {/* <div className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-gray-400">
                <ChevronDown size={18} />
              </div> */}
            </div>
          </div>

          {/* Product Code (Disabled) */}
          <div className={form.field}>
            <label className={form.label}>รหัสสินค้า</label>
            <input
              name="productCode"
              className={`${form.input} cursor-not-allowed bg-gray-100 text-gray-500`}
              placeholder="Auto-filled from Job No."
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
                  <option value="" disabled>-</option>
                  {MOCK_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
                {/* <div className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-gray-400">
                  <ChevronDown size={18} />
                </div> */}
              </div>
            </div>

            <div className={form.field}>
              <label className={form.label}>Qty/Box</label>
              <input
                name="qtyPerBox"
                type="number"
                className={`${form.input} text-center`}
                placeholder="140"
                value={formData.qtyPerBox}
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
  );
}