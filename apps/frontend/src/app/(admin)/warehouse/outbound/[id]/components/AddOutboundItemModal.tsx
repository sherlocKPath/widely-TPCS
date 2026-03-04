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

export interface OutboundItemFormData {
  productCode: string;
  jobNo: string;
  jobOrderId: string;
  location: string;
  qtyPerBox: number | "";
  totalQty: number | "";
  pieceQty: number | "";
  remark: string;
}

interface AddOutboundItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: OutboundItemFormData) => void;
  initialData?: Partial<OutboundItemFormData>;
  isEditing?: boolean;
}

const emptyForm: OutboundItemFormData = {
  productCode: "",
  jobNo: "",
  jobOrderId: "",
  location: "",
  qtyPerBox: "",
  totalQty: "",
  pieceQty: "",
  remark: "",
};

export default function AddOutboundItemModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  isEditing = false,
}: AddOutboundItemModalProps) {
  const [formData, setFormData] = useState<OutboundItemFormData>(() => {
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
        totalQty:
          initialData.totalQty === undefined || initialData.totalQty === null
            ? ""
            : initialData.totalQty,
        pieceQty:
          initialData.pieceQty === undefined || initialData.pieceQty === null
            ? ""
            : initialData.pieceQty,
        remark: initialData.remark ?? "",
      };
    }
    return emptyForm;
  });

  const [error, setError] = useState<string | null>(null);

  // --- Job Order Combobox ---
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [jobOrders, setJobOrders] = useState<JobOrderItem[]>([]);
  const [jobSearch, setJobSearch] = useState("");
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);

  // --- Pack Size Combobox ---
  const [packSizes, setPackSizes] = useState<PackSizeLookupDto[]>([]);
  const [selectedPackSize, setSelectedPackSize] = useState<PackSizeLookupDto | null>(null);
  const [isLoadingPacks, setIsLoadingPacks] = useState(false);
  const [packPopoverOpen, setPackPopoverOpen] = useState(false);

  // --- Location Combobox ---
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
    masterService
      .getLocations()
      .then((res) => {
        if (isMounted && res.data.success && res.data.data) {
          setLocations(res.data.data);
        }
      })
      .catch(console.error);
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Reset pack size when modal closes
  useEffect(() => {
    if (!isOpen) {
      setPackSizes([]);
      setSelectedPackSize(null);
    }
  }, [isOpen]);

  // Load Pack Sizes when product code is known
  useEffect(() => {
    if (isOpen && formData.productCode) {
      let isMounted = true;
      setIsLoadingPacks(true);
      demoldService
        .lookupPackSizes(formData.productCode)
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
        .catch(() => {
          if (isMounted) setPackSizes([]);
        })
        .finally(() => {
          if (isMounted) setIsLoadingPacks(false);
        });
      return () => {
        isMounted = false;
      };
    }
  }, [isOpen, formData.productCode, isEditing]);

  // Auto-calculate pieceQty from totalQty * qtyPerBox
  useEffect(() => {
    const qty = Number(formData.totalQty);
    const perBox = Number(formData.qtyPerBox);
    if (qty > 0 && perBox > 0) {
      setFormData((prev) => ({ ...prev, pieceQty: qty * perBox }));
    }
  }, [formData.totalQty, formData.qtyPerBox]);

  // Load Job Orders with debounce
  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;

    const timer = setTimeout(() => {
      if (isMounted) setIsLoadingJobs(true);
      jobOrderService
        .getJobOrders({ search: jobSearch, pageSize: 20 })
        .then((res) => {
          if (isMounted && res.data.success && res.data.data) {
            setJobOrders(res.data.data.items);
          }
        })
        .catch(console.error)
        .finally(() => {
          if (isMounted) setIsLoadingJobs(false);
        });
    }, 500);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [isOpen, jobSearch]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setError(null);
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === "qtyPerBox" || name === "totalQty" || name === "pieceQty"
          ? value === ""
            ? ""
            : Number(value)
          : value,
    }));
  };

  const handleSubmit = () => {
    if (!formData.productCode) {
      setError("กรุณาระบุรหัสสินค้า");
      return;
    }
    if (!formData.qtyPerBox || Number(formData.qtyPerBox) <= 0) {
      setError("กรุณาระบุจำนวนชิ้น/กล่อง (Qty/Box) ให้ถูกต้อง");
      return;
    }
    if (!formData.totalQty || Number(formData.totalQty) <= 0) {
      setError("กรุณาระบุจำนวนกล่องที่เบิก (Boxes) ให้ถูกต้อง");
      return;
    }
    onSave(formData);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={false}
      className="max-w-2xl"
    >
      {/* Modal Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-orange-500 p-6 text-white">
        <div className="flex items-center space-x-3">
          {isEditing ? <Edit2 size={24} /> : <Plus size={24} />}
          <h3 className="text-lg font-black tracking-tight uppercase">
            {isEditing ? "แก้ไขรายการเบิกสินค้า" : "เพิ่มรายการสินค้าเบิกออกจากคลัง"}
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
      <div className="max-h-[75vh] space-y-5 overflow-y-auto p-8">
        {/* Error Alert */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-600">
            {error}
          </div>
        )}

        {/* Row 1: Job No. (optional) + Product Code */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* Job No. Combobox (optional) */}
          <div className={form.field}>
            <label className={form.label}>
              Job No. <span className="text-xs font-normal text-gray-400">(ไม่บังคับ)</span>
            </label>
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
                <PopoverContent className="w-80 p-0">
                  <Command>
                    <CommandInput
                      placeholder="ค้นหา Job No. หรือ รหัสสินค้า..."
                      value={jobSearch}
                      onValueChange={setJobSearch}
                    />
                    <CommandList>
                      {isLoadingJobs && (
                        <div className="p-2 text-center text-xs">Loading...</div>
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
                                setSelectedPackSize(null);
                                setFormData((prev) => ({
                                  ...prev,
                                  jobNo: selectedJob.jobNo,
                                  jobOrderId: selectedJob.id,
                                  productCode: selectedJob.productCode,
                                  qtyPerBox: "",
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

          {/* Product Code */}
          <div className={form.field}>
            <label className={form.label}>รหัสสินค้า *</label>
            <input
              name="productCode"
              value={formData.productCode}
              onChange={handleInputChange}
              placeholder="เช่น ABC-001"
              className={form.input}
              disabled={!!formData.jobOrderId && isEditing}
            />
          </div>
        </div>

        {/* Row 2: Pack Size + Location */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* Pack Size (Qty/Box) */}
          <div className={form.field}>
            <label className={form.label}>จำนวนชิ้น/กล่อง (Pack Size) *</label>
            {isLoadingPacks ? (
              <div className="py-3 text-center text-xs text-gray-400">
                กำลังโหลด Pack Size...
              </div>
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
                          — {selectedPackSize.amount} ชิ้น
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
                                setFormData((prev) => ({
                                  ...prev,
                                  qtyPerBox: ps.amount,
                                }));
                                setPackPopoverOpen(false);
                              }}
                            >
                              <span className="font-bold">
                                {ps.packSizeCode ?? "Default"}
                              </span>
                              <span className="ml-2 text-xs text-gray-400">
                                — {ps.amount} ชิ้น
                              </span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </PopoverPortal>
              </Popover>
            ) : (
              <input
                name="qtyPerBox"
                type="number"
                min="1"
                value={formData.qtyPerBox}
                onChange={handleInputChange}
                placeholder="จำนวนชิ้นต่อกล่อง"
                className={`${form.input} text-center`}
              />
            )}
          </div>

          {/* Location */}
          <div className={form.field}>
            <label className={form.label}>
              ตำแหน่งสินค้า (Location){" "}
              <span className="text-xs font-normal text-gray-400">(ไม่บังคับ)</span>
            </label>
            <Popover
              open={locationPopoverOpen}
              onOpenChange={setLocationPopoverOpen}
            >
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={locationPopoverOpen}
                  className="w-full justify-between font-normal text-slate-800"
                >
                  {formData.location
                    ? locations.find(
                        (l) => l.locationCode === formData.location,
                      )?.locationName +
                        " (" +
                        formData.location +
                        ")" || formData.location
                    : "เลือก Location..."}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverPortal>
                <PopoverContent className="w-80 p-0" side="bottom">
                  <Command>
                    <CommandInput
                      placeholder="ค้นหา Location..."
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
                              setFormData((prev) => ({
                                ...prev,
                                location: loc.locationCode,
                              }));
                              setLocationPopoverOpen(false);
                            }}
                          >
                            {loc.locationName}{" "}
                            <span className="ml-2 text-xs text-slate-400">
                              ({loc.locationCode})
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
        </div>

        {/* Row 3: Qty inputs */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className={form.field}>
            <label className={form.label}>จำนวนกล่องที่เบิก *</label>
            <input
              name="totalQty"
              type="number"
              min="1"
              value={formData.totalQty}
              onChange={handleInputChange}
              placeholder="0"
              className={`${form.input} text-center font-bold`}
            />
          </div>
          <div className={form.field}>
            <label className={form.label}>
              รวมจำนวนชิ้น{" "}
              <span className="text-xs font-normal text-gray-400">(คำนวณอัตโนมัติ)</span>
            </label>
            <input
              name="pieceQty"
              type="number"
              min="0"
              value={formData.pieceQty}
              onChange={handleInputChange}
              placeholder="0"
              className={`${form.input} text-center font-bold text-blue-700`}
            />
          </div>
        </div>

        {/* Row 4: Remark */}
        <div className={form.field}>
          <label className={form.label}>
            หมายเหตุ{" "}
            <span className="text-xs font-normal text-gray-400">(ไม่บังคับ)</span>
          </label>
          <input
            name="remark"
            value={formData.remark}
            onChange={handleInputChange}
            placeholder="หมายเหตุ..."
            className={form.input}
          />
        </div>
      </div>

      {/* Modal Footer */}
      <div className="flex justify-end space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
        <button onClick={onClose} className={`${btn.base} ${btn.md} ${btn.secondary}`}>
          ยกเลิก
        </button>
        <button onClick={handleSubmit} className={`${btn.base} ${btn.md} ${btn.primary}`}>
          <Save size={18} />
          <span>บันทึกข้อมูล</span>
        </button>
      </div>
    </Modal>
  );
}
