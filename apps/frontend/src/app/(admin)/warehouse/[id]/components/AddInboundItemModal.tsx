"use client";

import React, { useState, useEffect } from "react";
import { Plus, Edit2, Save, X, ChevronsUpDown } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import { jobOrderService } from "@/services/jobOrderService";
import { demoldService } from "@/services/demoldService";
import { masterService } from "@/services/masterService";
import type { JobOrderItem } from "@/types/production";
import type { PackSizeLookupDto } from "@/types/demold";
import type { LocationOption } from "@/types/master";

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
import CreatePackSizeModal from "@/components/pack-size/CreatePackSizeModal";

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

  const [slotCount, setSlotCount] = useState(
    initialData?.slots ? Math.max(17, initialData.slots.length) : 17
  );

  // --- State สำหรับ Combobox ---
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [jobOrders, setJobOrders] = useState<JobOrderItem[]>([]);
  const [jobSearch, setJobSearch] = useState("");
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- State สำหรับ Locations ---
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [locationPopoverOpen, setLocationPopoverOpen] = useState(false);
  const [locationSearch, setLocationSearch] = useState("");

  // Load Locations when modal opens
  useEffect(() => {
    if (!isOpen) {
      setLocationPopoverOpen(false);
      setLocationSearch("");
      return;
    }
    let isMounted = true;
    masterService.getLocations()
      .then((res) => {
        if (isMounted && res.data.success && res.data.data) {
          setLocations(res.data.data);
        }
      })
      .catch(console.error);
    return () => { isMounted = false; };
  }, [isOpen]);

  // --- State สำหรับ Pack Size Combobox ---
  const [packSizes, setPackSizes] = useState<PackSizeLookupDto[]>([]);
  const [selectedPackSize, setSelectedPackSize] = useState<PackSizeLookupDto | null>(null);
  const [isLoadingPacks, setIsLoadingPacks] = useState(false);
  const [packPopoverOpen, setPackPopoverOpen] = useState(false);
  const [showCreatePackSize, setShowCreatePackSize] = useState(false);

  // Reset packSize when modal closes
  useEffect(() => {
    if (!isOpen) {
      setPackSizes([]);
      setSelectedPackSize(null);
    }
  }, [isOpen]);

  // Load Pack Sizes when Product Code is available (useful for editing or when selected)
  useEffect(() => {
    if (isOpen && formData.productCode) {
      let isMounted = true;
      setIsLoadingPacks(true);
      demoldService.lookupPackSizes(formData.productCode)
        .then((res) => {
          if (isMounted && res.data.success && res.data.data) {
            setPackSizes(res.data.data);
            if (formData.qtyPerBox) {
              const matched = res.data.data.find((p) => p.amount === formData.qtyPerBox);
              if (matched) setSelectedPackSize(matched);
            } else if (res.data.data.length === 1 && !isEditing) {
              const pack = res.data.data[0];
              setSelectedPackSize(pack);
              setFormData((prev) => ({ ...prev, qtyPerBox: pack.amount }));
            }
          }
        })
        .catch(() => { if (isMounted) setPackSizes([]); })
        .finally(() => { if (isMounted) setIsLoadingPacks(false); });
      return () => { isMounted = false; };
    }
  }, [isOpen, formData.productCode, isEditing]);

  const handleSelectJobProduct = (productCode: string) => {
    setSelectedPackSize(null);
    setFormData((prev) => ({ ...prev, qtyPerBox: "" }));
  };

  const handlePackSizeCreated = (newPack: { id: string; packSizeCode: string; amount: number }) => {
    setShowCreatePackSize(false);
    // Re-fetch pack sizes and auto-select the new one
    if (formData.productCode) {
      demoldService.lookupPackSizes(formData.productCode)
        .then((res) => {
          if (res.data.success && res.data.data) {
            setPackSizes(res.data.data);
            const matched = res.data.data.find((p) => p.id === newPack.id);
            if (matched) {
              setSelectedPackSize(matched);
              setFormData((prev) => ({ ...prev, qtyPerBox: matched.amount }));
            }
          }
        })
        .catch(console.error);
    }
  };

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
        .getJobOrders({ search: jobSearch, pageSize: 20, status: "COMPLETED,IN_PRODUCTION" }) // ส่งคำค้นหาและกรองเอาเฉพาะ COMPLETED และ IN_PRODUCTION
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

  const handleAddSlot = () => {
    setSlotCount((prev) => prev + 1);
    setFormData((prev) => ({
      ...prev,
      slots: [...prev.slots, null],
    }));
  };

  const handleSlotChange = (index: number, value: string) => {
    setFormData((prev) => {
      const newSlots = [...prev.slots];
      newSlots[index] = value === "" ? null : Number(value);
      return { ...prev, slots: newSlots };
    });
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

    if (!formData.location) {
      setError("กรุณาเลือกที่จัดเก็บ");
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
                                  handleSelectJobProduct(selectedJob.productCode);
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
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-center placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-80 disabled:text-slate-700"
                placeholder="กรุณาเลือก Job No. ก่อน"
                value={formData.productCode}
                readOnly
                disabled
              />
            </div>

            {/* Pack Size (Qty/Box) */}
            <div className={form.field}>
              <div className="flex items-center justify-between">
                <label className={form.label}>จำนวนชิ้น/กล่อง (Pack Size)</label>
                {formData.productCode && (
                  <button
                    type="button"
                    onClick={() => setShowCreatePackSize(true)}
                    className="flex h-6 w-6 items-center justify-center rounded-full border border-brand-200 bg-brand-50 text-brand-600 transition-colors hover:bg-brand-100"
                    title="เพิ่ม Pack Size ใหม่"
                  >
                    <Plus size={14} />
                  </button>
                )}
              </div>
              {isLoadingPacks ? (
                <div className="text-center text-xs text-gray-400 py-3">กำลังโหลด Pack Size...</div>
              ) : packSizes.length > 0 ? (
                <Popover open={packPopoverOpen} onOpenChange={setPackPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={packPopoverOpen}
                      className="w-full justify-between font-normal text-slate-800"
                    >
                      {selectedPackSize ? (
                        <span>
                          {selectedPackSize.packSizeCode ?? "Default"}{" "}
                          <span className="text-gray-400">
                            — บรรจุ {selectedPackSize.amount} ชิ้น
                          </span>
                        </span>
                      ) : (
                        "เลือก Pack Size..."
                      )}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverPortal>
                    <PopoverContent className="w-80 p-0">
                      <Command>
                        <CommandInput placeholder="ค้นหา Pack Size..." />
                        <CommandList>
                          <CommandEmpty>ไม่พบข้อมูล</CommandEmpty>
                          <CommandGroup>
                            {packSizes.map((ps) => (
                              <CommandItem
                                key={ps.id}
                                value={`${ps.packSizeCode ?? "Default"} ${ps.amount}`}
                                onSelect={() => {
                                  setSelectedPackSize(ps);
                                  setFormData((prev) => ({ ...prev, qtyPerBox: ps.amount }));
                                  setPackPopoverOpen(false);
                                }}
                              >
                                <span className="font-bold">
                                  {ps.packSizeCode ?? "Default"}
                                </span>
                                <span className="ml-2 text-xs text-gray-400">
                                  — บรรจุ {ps.amount} ชิ้น
                                </span>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </PopoverPortal>
                </Popover>
              ) : formData.productCode ? (
                <p className="text-xs text-amber-600 dark:text-amber-400 py-2">ไม่พบ Pack Size สำหรับสินค้านี้</p>
              ) : (
                <input
                  type="text"
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-center placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-80 disabled:text-slate-700"
                  placeholder="กรุณาเลือก Job No. ก่อน"
                  disabled
                />
              )}
            </div>

            {/* Location Combobox */}
            <div className={form.field}>
              <label className={form.label}>ที่จัดเก็บ</label>
              <Popover open={locationPopoverOpen} onOpenChange={setLocationPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={locationPopoverOpen}
                    className="w-full justify-between font-normal text-slate-800"
                  >
                    {formData.location
                      ? locations.find((l) => l.locationCode === formData.location)?.locationName + " (" + formData.location + ")" || formData.location
                      : "เลือกที่จัดเก็บ..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverPortal>
                  <PopoverContent className="w-80 p-0" side="bottom">
                    <Command>
                      <CommandInput
                        placeholder="ค้นหาที่จัดเก็บ..."
                        value={locationSearch}
                        onValueChange={setLocationSearch}
                      />
                      <CommandList className="max-h-[200px] overflow-y-auto">
                        <CommandEmpty>ไม่พบข้อมูล</CommandEmpty>
                        <CommandGroup>
                          {locations.map((loc) => (
                            <CommandItem
                              key={loc.locationCode}
                              value={`${loc.locationName} ${loc.locationCode}`}
                              onSelect={() => {
                                setFormData((prev) => ({ ...prev, location: loc.locationCode }));
                                setLocationPopoverOpen(false);
                              }}
                            >
                              {loc.locationName} <span className="ml-2 text-xs text-slate-400">({loc.locationCode})</span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </PopoverPortal>
              </Popover>
            </div>
          </div>

          {/* Right Column: Slots 1-17 */}
          <div className="lg:col-span-8">
            <div className="mb-4 flex items-center justify-between border-b pb-2">
              <h4 className="text-xs font-black tracking-widest text-slate-400 uppercase">
                ข้อมูลรายช่อง
              </h4>
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddSlot}
                className="h-8 gap-1 rounded-xl text-xs font-bold text-brand-600 border-brand-200 hover:bg-brand-50"
              >
                <Plus size={14} /> เพิ่มช่อง
              </Button>
            </div>

            <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 mb-8">
              {Array.from({ length: slotCount }, (_, i) => (
                <div key={i} className="space-y-1">
                  <label className="block text-center text-[10px] font-bold text-slate-400 uppercase">
                    ช่อง {i + 1}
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

            {/* เศษ (Moved below slots) */}
            <div className="mr-auto max-w-xs border-t border-slate-100 pt-6">
              <label className="text-xs font-bold tracking-wider text-slate-500 mb-1.5 block">
                เศษ
              </label>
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

        {/* Modal Footer */}
        <div className="flex justify-end space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
          <button
            onClick={onClose}
            className={`${btn.base} ${btn.md} ${btn.secondary}`}
          >
            ยกเลิก
          </button>
          <button
            onClick={handleSubmit}
            className={`${btn.base} ${btn.md} ${btn.primary}`}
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

      <CreatePackSizeModal
        isOpen={showCreatePackSize}
        onClose={() => setShowCreatePackSize(false)}
        onCreated={handlePackSizeCreated}
        productCode={formData.productCode}
      />
    </>
  );
}
