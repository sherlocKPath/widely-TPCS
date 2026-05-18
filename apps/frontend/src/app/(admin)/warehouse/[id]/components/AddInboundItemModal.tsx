"use client";

import React, { useState, useEffect } from "react";
import { Plus, Edit2, Save, X, ChevronsUpDown, Search, AlertTriangle } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import MobileSearchSelect from "@/components/ui/MobileSearchSelect";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import { jobOrderService } from "@/services/jobOrderService";
import { demoldService } from "@/services/demoldService";
import { masterService } from "@/services/masterService";
import { validatePositiveQty, blockNonDigitKeys, validateSlots } from "@/lib/validationForm";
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
  itemPackId: string;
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
  isReadOnly?: boolean;
  existingJobIds?: string[];
}

const emptyForm: InboundItemFormData = {
  productCode: "",
  jobNo: "",
  jobOrderId: "",
  location: "",
  itemPackId: "",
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
  isReadOnly = false,
  existingJobIds = [],
}: AddInboundItemModalProps) {
  const [formData, setFormData] = useState<InboundItemFormData>(() => {
    if (initialData) {
      return {
        productCode: initialData.productCode ?? "",
        jobNo: initialData.jobNo ?? "",
        jobOrderId: initialData.jobOrderId ?? "",
        location: initialData.location ?? "",
        itemPackId: initialData.itemPackId ?? "",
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

  // Load Locations by productCode
  useEffect(() => {
    if (!isOpen) {
      setLocationPopoverOpen(false);
      setLocationSearch("");
      return;
    }
    if (!formData.productCode) {
      setLocations([]);
      return;
    }
    let isMounted = true;
    masterService.getLocationsByItemCode(formData.productCode)
      .then((res) => {
        if (isMounted && res.data.success && res.data.data) {
          setLocations(res.data.data);
        }
      })
      .catch(console.error);
    return () => { isMounted = false; };
  }, [isOpen, formData.productCode]);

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
              const matched =
                res.data.data.find((p) => p.packAmount === formData.qtyPerBox) ??
                res.data.data.find((p) => p.amount === formData.qtyPerBox);
              if (matched) {
                setSelectedPackSize(matched);
                setFormData((prev) => ({ ...prev, itemPackId: matched.id, qtyPerBox: matched.packAmount }));
              }
            } else if (res.data.data.length === 1 && !isEditing) {
              const pack = res.data.data[0];
              setSelectedPackSize(pack);
              setFormData((prev) => ({ ...prev, itemPackId: pack.id, qtyPerBox: pack.packAmount }));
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
    setLocations([]);
    setFormData((prev) => ({ ...prev, itemPackId: "", qtyPerBox: "", location: "" }));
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
              setFormData((prev) => ({ ...prev, qtyPerBox: matched.packAmount }));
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
        .getJobOrders({ search: jobSearch, pageSize: 20, status: "IN_PRODUCTION" }) // ตัด COMPLETED ออก — Job ปิดงานแล้ว ห้ามรับเข้าคลัง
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

    // Validate qtyPerBox — ห้ามเป็น 0 หรือค่าติดลบ
    const qtyErr = validatePositiveQty(formData.qtyPerBox, "จำนวนชิ้น/แพ็ค (เข้าคลัง)");
    if (qtyErr) {
      setError(qtyErr);
      return;
    }

    if (!formData.location) {
      setError("กรุณาเลือกที่จัดเก็บ");
      return;
    }

    // Validate slots — ต้องมีการกรอกอย่างน้อย 1 ช่อง
    const slotsErr = validateSlots(formData.slots);
    if (slotsErr) {
      setError(slotsErr);
      return;
    }

    // Validate slots — ถ้ามีค่า ต้องมากกว่า 0 (ไม่ติดลบ / ไม่เป็น 0)
    for (let i = 0; i < formData.slots.length; i++) {
      const slotVal = formData.slots[i];
      if (slotVal != null) {
        if (slotVal <= 0) {
          setError(`ช่อง ${i + 1}: จำนวนต้องมากกว่า 0 (ไม่อนุญาตค่า 0 หรือค่าติดลบ)`);
          return;
        }
      }
    }

    // Validate remainderQty — ถ้ามีค่า ต้องมากกว่า 0
    if (formData.remainderQty !== "" && formData.remainderQty != null) {
      if (Number(formData.remainderQty) < 0) {
        setError("เศษ (Remainder) ต้องไม่เป็นค่าติดลบ");
        return;
      }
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
        disableClickOutside={true}
        className="max-w-5xl"
      >
        {/* Modal Header */}
        <div className={`flex items-center justify-between border-b border-slate-100 p-6 text-white ${isReadOnly ? "bg-gray-600" : "bg-brand-500"}`}>
          <div className="flex items-center space-x-3">
            {isReadOnly ? <Search size={24} /> : isEditing ? <Edit2 size={24} /> : <Plus size={24} />}
            <h3 className="text-lg font-black tracking-tight uppercase">
              {isReadOnly ? "ดูข้อมูลรายการสินค้า (อ่านอย่างเดียว)" : isEditing ? "แก้ไขรายการสินค้า" : "เพิ่มรายการสินค้าส่งเข้าคลัง"}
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
          {isReadOnly && (
            <div className="col-span-full flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-400">
              <AlertTriangle size={18} className="shrink-0" />
              <span>
                Job นี้ปิดงานแล้ว (ผลิตเสร็จ) — โหมดอ่านอย่างเดียว
                หากต้องการแก้ไข กรุณาเปลี่ยน <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs dark:bg-amber-900/40">finish_flag</code> ใน ERP เป็น 0 ก่อน
              </span>
            </div>
          )}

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
              <label className={form.label}>Job No. <span className="text-black-500">*</span></label>
              <MobileSearchSelect
                open={popoverOpen}
                onOpenChange={setPopoverOpen}
                value={formData.jobNo}
                placeholder="เลือก Job Order..."
                searchPlaceholder="ค้นหา Job No. หรือ รหัสสินค้า..."
                searchValue={jobSearch}
                onSearchChange={setJobSearch}
                isLoading={isLoadingJobs}
                disabled={isEditing || isReadOnly}
              >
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
              </MobileSearchSelect>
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
                <label className={form.label}>จำนวนชิ้น/แพ็ค (เข้าคลัง) <span className="text-black-500">*</span></label>
                {formData.productCode && !isReadOnly && (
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
                      disabled={isReadOnly}
                      className="w-full justify-between font-normal text-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {selectedPackSize ? (
                        <span>
                          {selectedPackSize.packSizeCode ?? "Default"}{" "}
                          <span className="text-gray-400">
                            — บรรจุ {selectedPackSize.packAmount} ชิ้น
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
                                value={`${ps.packSizeCode ?? "Default"} ${ps.packAmount}`}
                                onSelect={() => {
                                  setSelectedPackSize(ps);
                                  setFormData((prev) => ({ ...prev, itemPackId: ps.id, qtyPerBox: ps.packAmount }));
                                  setPackPopoverOpen(false);
                                }}
                              >
                                <span className="font-bold">
                                  {ps.packSizeCode ?? "Default"}
                                </span>
                                <span className="ml-2 text-xs text-gray-400">
                                  — บรรจุ {ps.packAmount} ชิ้น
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

            {/* Location — MobileSearchSelect */}
            <div className={form.field}>
              <label className={form.label}>ที่จัดเก็บ <span className="text-black-500">*</span></label>
              <MobileSearchSelect
                open={locationPopoverOpen}
                onOpenChange={setLocationPopoverOpen}
                value={
                  formData.location
                    ? (locations.find((l) => l.locationCode === formData.location)?.locationName ?? "") +
                      " (" + formData.location + ")"
                    : ""
                }
                placeholder="เลือกที่จัดเก็บ..."
                searchPlaceholder="ค้นหาที่จัดเก็บ..."
                searchValue={locationSearch}
                onSearchChange={setLocationSearch}
                disabled={isReadOnly}
              >
                {locations.map((loc) => (
                  <CommandItem
                    key={loc.locationCode}
                    value={`${loc.locationName} ${loc.locationCode}`}
                    onSelect={() => {
                      setFormData((prev) => ({ ...prev, location: loc.locationCode }));
                      setLocationPopoverOpen(false);
                      setError(null);
                    }}
                  >
                    {loc.locationName}{" "}
                    <span className="ml-2 text-xs text-slate-400">
                      ({loc.locationCode})
                    </span>
                  </CommandItem>
                ))}
              </MobileSearchSelect>
            </div>
          </div>

          {/* Right Column: Slots 1-17 */}
          <div className="lg:col-span-8">
            <div className="mb-4 flex items-center justify-between border-b pb-2">
              <h4 className="text-xs font-black tracking-widest text-slate-400 uppercase">
                ข้อมูลรายช่อง
              </h4>
              {!isReadOnly && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAddSlot}
                  className="h-8 gap-1 rounded-xl text-xs font-bold text-brand-600 border-brand-200 hover:bg-brand-50"
                >
                  <Plus size={14} /> เพิ่มช่อง
                </Button>
              )}
            </div>

            <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 mb-8">
              {Array.from({ length: slotCount }, (_, i) => (
                <div key={i} className="space-y-1">
                  <label className="block text-center text-[10px] font-bold text-slate-400 uppercase">
                    ช่อง {i + 1}
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={isReadOnly}
                    className={`${form.input} px-1 py-2 text-center text-sm disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500`}
                    placeholder="-"
                    value={formData.slots[i] ?? ""}
                    onChange={(e) => handleSlotChange(i, e.target.value)}
                    onKeyDown={(e) => blockNonDigitKeys(e as unknown as KeyboardEvent)}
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
                min={0}
                disabled={isReadOnly}
                className={`${form.input} text-center disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500`}
                placeholder="-"
                value={formData.remainderQty}
                onChange={handleInputChange}
                onKeyDown={(e) => blockNonDigitKeys(e as unknown as KeyboardEvent)}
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
            {isReadOnly ? "ปิด" : "ยกเลิก"}
          </button>
          {!isReadOnly && (
            <button
              onClick={handleSubmit}
              className={`${btn.base} ${btn.md} ${btn.primary}`}
            >
              <Save size={18} />
              <span>บันทึกข้อมูล</span>
            </button>
          )}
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
