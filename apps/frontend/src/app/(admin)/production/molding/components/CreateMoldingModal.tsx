"use client";

import React, { useState, useEffect } from "react";
import { Save, Clock, ChevronsUpDown, Check } from "lucide-react";
import { Modal } from "@/components/ui/modal";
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
  const [shifts, setShifts] = useState<ShiftLookupItem[]>([]);
  const [machines, setMachines] = useState<MachineLookupItem[]>([]);
  const [shiftId, setShiftId] = useState<number | null>(null);
  const [machineId, setMachineId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);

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
      const res = await productionService.createOrder({
        jobOrderId: jobOrder.id,
        shiftId: shiftId ?? null,
        machineId: machineId,
      });
      if (res.data.success && res.data.data) {
        onCreated(res.data.data);
      }
    } catch {
      // stay on modal on error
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
        <div className="flex items-center space-x-3">
          <Clock size={22} />
          <div>
            <h3 className="text-lg font-black uppercase tracking-tight">
              สร้างบันทึกขึ้นรูป
            </h3>
            <p className="text-xs font-medium text-emerald-100">
              Job No. {jobOrder.jobNo} | {jobOrder.productCode}
            </p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="space-y-5 p-8">
        {/* ข้อมูล Job Order (read-only) */}
        <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-2">
          <div className="flex justify-between">
            <span className="text-[10px] font-bold uppercase text-slate-400">
              Job No.
            </span>
            <span className="text-sm font-black text-slate-700">
              {jobOrder.jobNo}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[10px] font-bold uppercase text-slate-400">
              รหัสสินค้า
            </span>
            <span className="text-sm font-bold text-slate-700">
              {jobOrder.productCode}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[10px] font-bold uppercase text-slate-400">
              จำนวน
            </span>
            <span className="text-sm font-bold text-slate-700">
              {jobOrder.quantity.toLocaleString()}
            </span>
          </div>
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

        {/* แสดงเวลาเริ่ม/สิ้นสุดจาก shift */}
        {selectedShift && (
          <div className="flex gap-4">
            <div className="flex-1 rounded-xl border border-blue-100 bg-blue-50 p-3">
              <p className="text-[9px] font-bold uppercase text-blue-400">
                เวลาเริ่ม
              </p>
              <p className="text-sm font-black text-blue-700">
                {selectedShift.startTime.slice(0, 5)} น.
              </p>
            </div>
            <div className="flex-1 rounded-xl border border-blue-100 bg-blue-50 p-3">
              <p className="text-[9px] font-bold uppercase text-blue-400">
                เวลาสิ้นสุด
              </p>
              <p className="text-sm font-black text-blue-700">
                {selectedShift.endTime.slice(0, 5)} น.
              </p>
            </div>
          </div>
        )}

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
