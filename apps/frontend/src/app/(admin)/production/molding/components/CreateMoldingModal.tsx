"use client";

import React, { useState, useEffect } from "react";
import { Save, Clock, ChevronsUpDown, Check, AlertCircle } from "lucide-react";
import axios from "axios";
import { Modal } from "@/components/ui/modal";
import FlatpickrDateInput from "@/components/ui/datepicker/FlatpickrDateInput";
import { masterService } from "@/services/masterService";
import { productionService } from "@/services/productionService";
import type { ShiftLookupItem, MachineLookupItem } from "@/types/master";
import type { JobOrderItem } from "@/types/production";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";

// --- shadcn/ui components ---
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
import { cn } from "@/lib/utils";

interface CreateMoldingModalProps {
  jobOrder: JobOrderItem;
  onClose: () => void;
  onCreated: (productionOrderId: string) => void;
}

export default function CreateMoldingModal({
  jobOrder,
  onClose,
  onCreated,
}: CreateMoldingModalProps) {
  const [productionDate, setProductionDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [shifts, setShifts] = useState<ShiftLookupItem[]>([]);
  const [machines, setMachines] = useState<MachineLookupItem[]>([]);
  const [shiftId, setShiftId] = useState<number | null>(null);
  const [machineId, setMachineId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Popover open state
  const [shiftPopoverOpen, setShiftPopoverOpen] = useState(false);
  const [machinePopoverOpen, setMachinePopoverOpen] = useState(false);

  // โหลดข้อมูล shifts และ machines (กรอง type = VAC)
  useEffect(() => {
    masterService
      .getShifts()
      .then((res) => {
        if (res.data.success && res.data.data) setShifts(res.data.data);
      })
      .catch(console.error);

    masterService
      .getMachines("VAC")
      .then((res) => {
        if (res.data.success && res.data.data) setMachines(res.data.data);
      })
      .catch(console.error);
  }, []);

  // ดึง start_time / end_time จาก shift ที่เลือก
  const selectedShift = shifts.find((s) => s.id === shiftId);
  const selectedMachine = machines.find((m) => m.id === machineId);

  const handleSave = async () => {
    if (!machineId) return;
    try {
      setIsSaving(true);
      setErrorMessage(null);
      const res = await productionService.createOrder({
        jobOrderId: jobOrder.id,
        shiftId: shiftId ?? null,
        machineId: machineId,
        productionDate: productionDate,
      });
      if (res.data.success && res.data.data) {
        onCreated(res.data.data);
      }
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setErrorMessage(err.response.data.message);
      } else {
        setErrorMessage("เกิดข้อผิดพลาดในการบันทึกข้อมูล");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const isSaveDisabled = !machineId || isSaving;

  return (
    <Modal
      isOpen
      onClose={onClose}
      showCloseButton={false}
      className="max-w-lg border-none !p-0"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-50 bg-emerald-600 p-8 text-white rounded-t-[20px]">
        <div className="flex items-start space-x-3">
          <Clock size={22} className="mt-2 shrink-0" />
          <div>
            <h3 className="text-lg font-black uppercase tracking-tight">
              สร้างบันทึกขึ้นรูป
            </h3>
            <p className="text-xs font-medium text-emerald-100">
              Job No: {jobOrder.jobNo}
            </p>
            <p className="text-xs font-medium text-emerald-100">
              รหัสสินค้า: {jobOrder.productCode}
            </p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="space-y-5 p-8">
        {/* วันที่ผลิต */}
        <div className={form.field}>
          <label className={form.label}>วันที่ผลิต</label>
          <FlatpickrDateInput
            name="productionDate"
            value={productionDate}
            onChange={(_name, value) => setProductionDate(value)}
            maxDate={new Date().toISOString().split("T")[0]}
          />
        </div>

        {/* กะผลิต — Combobox */}
        <div className={form.field}>
          <label className={form.label}>กะผลิต</label>
          <Popover open={shiftPopoverOpen} onOpenChange={setShiftPopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={shiftPopoverOpen}
                className="w-full justify-between font-normal text-slate-800"
              >
                {selectedShift ? (
                  <span>
                    {selectedShift.name}{" "}
                    <span className="text-gray-400">
                      ({selectedShift.startTime.slice(0, 5)} -{" "}
                      {selectedShift.endTime.slice(0, 5)})
                    </span>
                  </span>
                ) : (
                  "เลือกกะผลิต..."
                )}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverPortal>
              <PopoverContent className="w-80 p-0" side="bottom">
                <Command>
                  <CommandInput placeholder="ค้นหากะผลิต..." />
                  <CommandList>
                    <CommandEmpty>ไม่พบข้อมูลกะผลิต</CommandEmpty>
                    <CommandGroup>
                      {shifts.map((s) => (
                        <CommandItem
                          key={s.id}
                          value={`${s.name} ${s.startTime} ${s.endTime}`}
                          onSelect={() => {
                            setShiftId(
                              shiftId === s.id ? null : s.id
                            );
                            setShiftPopoverOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              shiftId === s.id
                                ? "opacity-100"
                                : "opacity-0"
                            )}
                          />
                          <span className="font-bold">{s.name}</span>
                          <span className="ml-2 text-xs text-slate-400">
                            {s.startTime.slice(0, 5)} - {s.endTime.slice(0, 5)}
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

        {/* เครื่องจักร — Combobox */}
        <div className={form.field}>
          <label className={form.label}>
            เครื่องจักร <span className="text-red-500">*</span>
          </label>
          <Popover
            open={machinePopoverOpen}
            onOpenChange={setMachinePopoverOpen}
          >
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={machinePopoverOpen}
                className="w-full justify-between font-normal text-slate-800"
              >
                {selectedMachine ? (
                  <span>
                    {selectedMachine.machineCode}
                    {selectedMachine.machineName && (
                      <span className="ml-1 text-gray-400">
                        ({selectedMachine.machineName})
                      </span>
                    )}
                  </span>
                ) : (
                  "เลือกเครื่องจักร..."
                )}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverPortal>
              <PopoverContent className="w-80 p-0" side="bottom">
                <Command>
                  <CommandInput placeholder="ค้นหาเครื่องจักร..." />
                  <CommandList>
                    <CommandEmpty>ไม่พบข้อมูลเครื่องจักร</CommandEmpty>
                    <CommandGroup>
                      {machines.map((m) => (
                        <CommandItem
                          key={m.id}
                          value={`${m.machineCode} ${m.machineName ?? ""}`}
                          onSelect={() => {
                            setMachineId(
                              machineId === m.id ? null : m.id
                            );
                            setMachinePopoverOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              machineId === m.id
                                ? "opacity-100"
                                : "opacity-0"
                            )}
                          />
                          <span className="font-bold">{m.machineCode}</span>
                          {m.machineName && (
                            <span className="ml-2 text-xs text-slate-400">
                              ({m.machineName})
                            </span>
                          )}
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

      {/* Error Message */}
      {errorMessage && (
        <div className="mx-8 mb-2 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          <AlertCircle size={16} className="shrink-0" />
          {errorMessage}
        </div>
      )}

      {/* Footer */}
      <div className="flex space-x-4 border-t bg-slate-50 p-6 rounded-b-[20px]">
        <button
          onClick={onClose}
          className={`${btn.base} ${btn.ghost} ${btn.md} flex-1 uppercase tracking-widest`}
        >
          ยกเลิก
        </button>
        <button
          onClick={handleSave}
          disabled={isSaveDisabled}
          className={`${btn.base} ${btn.primary} ${btn.md} flex-1 uppercase tracking-widest disabled:opacity-40`}
        >
          <Save size={16} />{" "}
          <span>{isSaving ? "กำลังบันทึก..." : "บันทึก"}</span>
        </button>
      </div>
    </Modal>
  );
}
