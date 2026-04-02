"use client";

import React, { useState, useEffect } from "react";
import { Save, Settings, ClipboardList, X } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import DatePickerModal from "@/components/ui/datepicker/DatePickerModal";
import type { ProductionOrderDetail } from "@/types/molding";
import type { ShiftLookupItem, MachineLookupItem } from "@/types/master";
import { masterService } from "@/services/masterService";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface UpdateProductionDetailsData {
  productionDate: string;
  machineId: number;
  machineCode: string;
  machineName: string;
  shiftId: number | null;
  shift: string | null;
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
  const [machineCode, setMachineCode] = useState("");
  const [shiftName, setShiftName] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [machines, setMachines] = useState<MachineLookupItem[]>([]);
  const [shifts, setShifts] = useState<ShiftLookupItem[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true); // Default to true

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
      setMachineCode(displayDetail.machineCode ?? "");
      setShiftName(displayDetail.shift ?? "");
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
      setIsLoadingOptions(true);
      Promise.all([
        masterService.getMachines("VAC"),
        masterService.getShifts()
      ])
        .then(([resMachines, resShifts]) => {
          if (resMachines.data.success && resMachines.data.data) {
            setMachines(resMachines.data.data);
          }
          if (resShifts.data.success && resShifts.data.data) {
            setShifts(resShifts.data.data);
          }
        })
        .catch((err) => console.error("Error loading options:", err))
        .finally(() => setIsLoadingOptions(false));
    } else {
      setIsLoadingOptions(false);
    }
  }, [activeModal]);

  const handleSave = () => {
    if (activeModal === "production details" && onSaveProductionDetails) {
      // ใช้เวลาจาก shift ที่เลือก (ถ้ามี) หรือจาก state
      const matchedShift = shifts.find((s) => s.name === shiftName);
      const matchedMachine = machines.find((m) => m.machineCode === machineCode);
      const finalStartTime = matchedShift
        ? matchedShift.startTime.slice(0, 5)
        : startTime;
      const finalEndTime = matchedShift
        ? matchedShift.endTime.slice(0, 5)
        : endTime;

      onSaveProductionDetails({
        productionDate: prodDate,
        machineId: matchedMachine?.id ?? displayDetail?.machineId ?? 0,
        machineCode: machineCode,
        machineName: matchedMachine?.machineName ?? displayDetail?.machineName ?? "",
        shiftId: matchedShift?.id ?? displayDetail?.shiftId ?? null,
        shift: shiftName,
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
    <Modal isOpen={!!activeModal} onClose={onClose} showCloseButton={false} disableClickOutside={true} className="max-w-lg">
      <form onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            {activeModal === "production details" && <ClipboardList className="h-5 w-5" />}
            {activeModal === "quality standards" && <Settings className="h-5 w-5" />}
            <h3 className="text-lg font-black tracking-tight uppercase">
              {MODAL_TITLES[activeModal] ?? `Edit ${activeModal}`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 transition-colors hover:bg-white/10"
          >
            <X size={24} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="space-y-6 p-8">
          {activeModal === "production details" && (
            <div className="space-y-5">
              {/* วันที่ผลิต — DatePickerModal */}
              <div className={form.field}>
                <label className={form.label}>วันที่ผลิต</label>
                <DatePickerModal
                  value={prodDate}
                  onSelect={(v) => setProdDate(v)}
                  placeholder="เลือกวันที่ผลิต"
                  maxDate={new Date()}
                />
              </div>

              {/* เครื่องจักร — Select */}
              <div className={form.field}>
                <label className={form.label}>เครื่องจักร</label>
                {isLoadingOptions ? (
                  <div className="flex h-10 w-full animate-pulse items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-400">
                    กำลังโหลดข้อมูล...
                  </div>
                ) : (
                  <Select
                    value={machineCode || undefined}
                    onValueChange={(v) => setMachineCode(v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="เลือกเครื่องจักร..." />
                    </SelectTrigger>
                    <SelectContent>
                      {/* Fallback item in case the original machine is not in the list (e.g., deleted or different category) */}
                      {machineCode && !machines.find((m) => m.machineCode === machineCode) && (
                        <SelectItem value={machineCode}>
                          {machineCode}{" "}
                          {displayDetail?.machineName ? `(${displayDetail.machineName})` : ""}
                        </SelectItem>
                      )}
                      {machines.map((m) => (
                        <SelectItem key={m.id} value={m.machineCode}>
                          {m.machineCode}
                          {m.machineName && (
                            <span className="text-muted-foreground ml-1">
                              ({m.machineName})
                            </span>
                          )}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* กะผลิต — Select */}
              <div className={form.field}>
                <label className={form.label}>กะผลิต</label>
                {isLoadingOptions ? (
                  <div className="flex h-10 w-full animate-pulse items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-400">
                    กำลังโหลดข้อมูล...
                  </div>
                ) : (
                  <Select
                    value={shiftName || undefined}
                    onValueChange={(v) => {
                      setShiftName(v);
                      const matched = shifts.find((s) => s.name === v);
                      if (matched) {
                        setStartTime(matched.startTime.slice(0, 5));
                        setEndTime(matched.endTime.slice(0, 5));
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="เลือกกะผลิต..." />
                    </SelectTrigger>
                    <SelectContent>
                      {shiftName && !shifts.find((s) => s.name === shiftName) && (
                        <SelectItem value={shiftName}>
                          {shiftName}
                        </SelectItem>
                      )}
                      {shifts.map((s) => (
                        <SelectItem key={s.id} value={s.name}>
                          {s.name}{" "}
                          <span className="text-muted-foreground">
                            ({s.startTime.slice(0, 5)} - {s.endTime.slice(0, 5)})
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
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
                <Label>ขนาด (กxยxส) mm</Label>
                <div className="grid grid-cols-3 gap-3">
                  <div className={form.field}>
                    <Label className="text-xs text-muted-foreground">กว้าง</Label>
                    <Input
                      type="number"
                      value={width}
                      onChange={(e) => setWidth(e.target.value)}
                      placeholder="กว้าง"
                    />
                  </div>
                  <div className={form.field}>
                    <Label className="text-xs text-muted-foreground">ยาว</Label>
                    <Input
                      type="number"
                      value={length}
                      onChange={(e) => setLength(e.target.value)}
                      placeholder="ยาว"
                    />
                  </div>
                  <div className={form.field}>
                    <Label className="text-xs text-muted-foreground">สูง</Label>
                    <Input
                      type="number"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      placeholder="สูง"
                    />
                  </div>
                </div>
              </div>

              {/* ความหนา — editable */}
              <div className={form.field}>
                <Label>ความหนา (Micron)</Label>
                <Input
                  type="number"
                  value={thickness}
                  onChange={(e) => setThickness(e.target.value)}
                  placeholder="ความหนา"
                />
              </div>

              {/* รหัสฟิล์ม — editable */}
              <div className={form.field}>
                <Label>รหัสฟิล์ม</Label>
                <Input
                  value={filmCode}
                  onChange={(e) => setFilmCode(e.target.value)}
                  placeholder="รหัสฟิล์ม"
                />
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="flex space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
          <button
            type="button"
            onClick={onClose}
            className={`${btn.base} ${btn.md} ${btn.secondary} flex-1 uppercase`}
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            className={`${btn.base} ${btn.md} ${btn.primary} flex-1 uppercase`}
          >
            <Save size={16} /> <span>บันทึกข้อมูล</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
