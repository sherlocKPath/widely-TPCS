"use client";

import React, { useState, useEffect } from "react";
import {
  Save,
  Settings,
  ClipboardList,
  Calendar,
  Layers,
  ChevronsUpDown,
  Check,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import ModalInput from "./ModalInput";
import type { ProductionOrderDetail } from "@/types/molding";
import type { ShiftLookupItem, MachineLookupItem } from "@/types/master";
import { masterService } from "@/services/masterService";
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

export interface UpdateProductionDetailsData {
  productionDate: string;
  machineId: number;
  shiftId: number | null;
  startTime: string;
  endTime: string;
}

export interface UpdateQualityStandardsData {
  filmCode: string | null;
  width: number | null;
  length: number | null;
  height: number | null;
  thickness: number | null;
  color: string | null;
}

interface EditCardModalProps {
  activeModal: string;
  displayDetail: ProductionOrderDetail | null;
  sizeDisplay: string;
  onClose: () => void;
  onSaveProductionDetails?: (data: UpdateProductionDetailsData) => void;
  onSaveQualityStandards?: (data: UpdateQualityStandardsData) => void;
}

// --- Modal title mapping ---
const MODAL_TITLES: Record<string, string> = {
  "production details": "แก้ไขรายละเอียดการผลิต",
  "quality standards": "แก้ไขข้อมูลสินค้า",
};

export default function EditCardModal({
  activeModal,
  displayDetail,
  sizeDisplay,
  onClose,
  onSaveProductionDetails,
  onSaveQualityStandards,
}: EditCardModalProps) {
  // --- Production Details state ---
  const [prodDate, setProdDate] = useState("");
  const [machineId, setMachineId] = useState<number | null>(null);
  const [shiftId, setShiftId] = useState<number | null>(null);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [machines, setMachines] = useState<MachineLookupItem[]>([]);
  const [shifts, setShifts] = useState<ShiftLookupItem[]>([]);

  // Popover open state
  const [shiftPopoverOpen, setShiftPopoverOpen] = useState(false);
  const [machinePopoverOpen, setMachinePopoverOpen] = useState(false);

  // --- Quality Standards state ---
  const [filmCode, setFilmCode] = useState("");
  const [width, setWidth] = useState("");
  const [length, setLength] = useState("");
  const [height, setHeight] = useState("");
  const [thickness, setThickness] = useState("");
  const [color, setColor] = useState("");

  // Sync form state when modal opens
  useEffect(() => {
    if (!displayDetail) return;

    if (activeModal === "production details") {
      setProdDate(displayDetail.productionDate ?? "");
      setMachineId(displayDetail.machineId || null);
      setShiftId(displayDetail.shiftId || null);
      setStartTime((displayDetail.startTime ?? "").slice(0, 5));
      setEndTime((displayDetail.endTime ?? "").slice(0, 5));
    }

    if (activeModal === "quality standards") {
      setFilmCode(displayDetail.filmCode ?? "");
      setWidth(displayDetail.width?.toString() ?? "");
      setLength(displayDetail.length?.toString() ?? "");
      setHeight(displayDetail.height?.toString() ?? "");
      setThickness(displayDetail.thickness?.toString() ?? "");
      setColor(displayDetail.color ?? "");
    }
  }, [activeModal, displayDetail]);

  // Load machines and shifts when production details modal opens
  useEffect(() => {
    if (activeModal === "production details") {
      masterService.getMachines("VAC").then((res) => {
        if (res.data.success && res.data.data) setMachines(res.data.data);
      }).catch(console.error);

      masterService.getShifts().then((res) => {
        if (res.data.success && res.data.data) setShifts(res.data.data);
      }).catch(console.error);
    }
  }, [activeModal]);

  // Derived selected items
  const selectedShift = shifts.find((s) => s.id === shiftId);
  const selectedMachine = machines.find((m) => m.id === machineId);

  const handleSave = () => {
    if (activeModal === "production details" && onSaveProductionDetails) {
      // ใช้เวลาจาก shift ที่เลือก (ถ้ามี) หรือจาก state
      const finalStartTime = selectedShift
        ? selectedShift.startTime.slice(0, 5)
        : startTime;
      const finalEndTime = selectedShift
        ? selectedShift.endTime.slice(0, 5)
        : endTime;

      onSaveProductionDetails({
        productionDate: prodDate,
        machineId: machineId ?? 0,
        shiftId: shiftId ?? null,
        startTime: finalStartTime,
        endTime: finalEndTime,
      });
    }

    if (activeModal === "quality standards" && onSaveQualityStandards) {
      onSaveQualityStandards({
        filmCode: filmCode || null,
        width: width !== "" ? Number(width) : null,
        length: length !== "" ? Number(length) : null,
        height: height !== "" ? Number(height) : null,
        thickness: thickness !== "" ? Number(thickness) : null,
        color: displayDetail?.color ?? null, // read-only — ส่งค่าเดิม
      });
    }
  };

  return (
    <Modal isOpen={!!activeModal} onClose={onClose} showCloseButton={false} className="max-w-lg border-none !p-0">
      {/* Modal Header */}
      <div className="flex items-center justify-between border-b border-slate-50 bg-brand-500 p-8 text-white rounded-t-[20px]">
        <div className="flex items-center space-x-3">
          {activeModal === "production details" && <ClipboardList size={22} />}
          {activeModal === "quality standards" && <Settings size={22} />}
          <h3 className="text-lg font-black uppercase tracking-tight">
            {MODAL_TITLES[activeModal] ?? `Edit ${activeModal}`}
          </h3>
        </div>
      </div>

      {/* Modal Body */}
      <div className="space-y-6 p-8">
        {activeModal === "production details" && (
          <div className="space-y-5">
            <ModalInput
              label="วันที่ผลิต"
              type="date"
              icon={<Calendar size={16} />}
              value={prodDate}
              onChange={(e) => setProdDate(e.target.value)}
            />

            {/* เครื่องจักร — Combobox */}
            <div className={form.field}>
              <label className={form.label}>เครื่องจักร</label>
              <Popover open={machinePopoverOpen} onOpenChange={setMachinePopoverOpen}>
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
                                setMachineId(machineId === m.id ? null : m.id);
                                setMachinePopoverOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  machineId === m.id ? "opacity-100" : "opacity-0"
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
                                const newId = shiftId === s.id ? null : s.id;
                                setShiftId(newId);
                                if (newId) {
                                  setStartTime(s.startTime.slice(0, 5));
                                  setEndTime(s.endTime.slice(0, 5));
                                }
                                setShiftPopoverOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  shiftId === s.id ? "opacity-100" : "opacity-0"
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

          </div>
        )}

        {activeModal === "quality standards" && (
          <div className="space-y-5">
            {/* ข้อมูล read-only: รหัสสินค้า, สี */}
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  รหัสสินค้า
                </span>
                <span className="text-sm font-black text-slate-700">
                  {displayDetail?.productCode || "-"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  สี
                </span>
                <span className="text-sm font-bold text-slate-700">
                  {displayDetail?.color || "-"}
                </span>
              </div>
            </div>

            {/* ขนาด (กxยxส) — editable */}
            <div className={form.field}>
              <label className={form.label}>ขนาด (กxยxส) mm</label>
              <div className="grid grid-cols-3 gap-3">
                <ModalInput
                  label="กว้าง"
                  type="number"
                  value={width}
                  onChange={(e) => setWidth(e.target.value)}
                />
                <ModalInput
                  label="ยาว"
                  type="number"
                  value={length}
                  onChange={(e) => setLength(e.target.value)}
                />
                <ModalInput
                  label="สูง"
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                />
              </div>
            </div>

            {/* ความหนา — editable */}
            <ModalInput
              label="ความหนา (Micron)"
              type="number"
              value={thickness}
              onChange={(e) => setThickness(e.target.value)}
            />

            {/* รหัสฟิลม์ — editable */}
            <ModalInput
              label="รหัสฟิลม์"
              icon={<Layers size={16} />}
              value={filmCode}
              onChange={(e) => setFilmCode(e.target.value)}
            />
          </div>
        )}

      </div>

      {/* Modal Footer */}
      <div className="flex space-x-4 border-t bg-slate-50 p-6 rounded-b-[20px]">
        <button
          onClick={onClose}
          className={`${btn.base} ${btn.ghost} ${btn.md} flex-1 uppercase tracking-widest`}
        >
          ยกเลิก
        </button>
        <button
          onClick={handleSave}
          className={`${btn.base} ${btn.primary} ${btn.md} flex-1 uppercase tracking-widest`}
        >
          <Save size={16} /> <span>บันทึก</span>
        </button>
      </div>
    </Modal>
  );
}
