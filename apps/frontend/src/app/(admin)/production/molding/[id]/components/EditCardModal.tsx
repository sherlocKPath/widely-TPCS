"use client";

import React, { useState, useEffect } from "react";
import {
  Save,
  Settings,
  Clock,
  ClipboardList,
  Package,
  Calendar,
  Layers,
  Monitor,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import ModalInput from "./ModalInput";
import type { ProductionOrderDetail } from "@/types/molding";
import type { ShiftLookupItem, MachineLookupItem } from "@/types/master";
import { masterService } from "@/services/masterService";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";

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
  const [machineId, setMachineId] = useState("");
  const [shiftId, setShiftId] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [machines, setMachines] = useState<MachineLookupItem[]>([]);
  const [shifts, setShifts] = useState<ShiftLookupItem[]>([]);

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
      setMachineId(displayDetail.machineId ? String(displayDetail.machineId) : "");
      setShiftId(displayDetail.shiftId ? String(displayDetail.shiftId) : "");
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
      masterService.getMachines().then((res) => {
        if (res.data.success && res.data.data) setMachines(res.data.data);
      }).catch(() => {});

      masterService.getShifts().then((res) => {
        if (res.data.success && res.data.data) setShifts(res.data.data);
      }).catch(() => {});
    }
  }, [activeModal]);

  const handleSave = () => {
    if (activeModal === "production details" && onSaveProductionDetails) {
      onSaveProductionDetails({
        productionDate: prodDate,
        machineId: Number(machineId),
        shiftId: shiftId ? Number(shiftId) : null,
        startTime,
        endTime,
      });
    }

    if (activeModal === "quality standards" && onSaveQualityStandards) {
      onSaveQualityStandards({
        filmCode: filmCode || null,
        width: width !== "" ? Number(width) : null,
        length: length !== "" ? Number(length) : null,
        height: height !== "" ? Number(height) : null,
        thickness: thickness !== "" ? Number(thickness) : null,
        color: color || null,
      });
    }
  };

  const isSaveDisabled = activeModal === "production statistics";

  return (
    <Modal isOpen={!!activeModal} onClose={onClose} showCloseButton={false} className="max-w-lg border-none !p-0">
      {/* Modal Header */}
      <div className="flex items-center justify-between border-b border-slate-50 bg-brand-500 p-8 text-white rounded-t-[20px]">
        <div className="flex items-center space-x-3">
          {activeModal === "production details" && <ClipboardList size={22} />}
          {activeModal === "quality standards" && <Settings size={22} />}
          {activeModal === "production statistics" && <Clock size={22} />}
          <h3 className="text-lg font-black uppercase tracking-tight">
            Edit {activeModal}
          </h3>
        </div>
      </div>

      {/* Modal Body */}
      <div className="space-y-6 p-8">
        {activeModal === "production details" && (
          <div className="space-y-4">
            <ModalInput
              label="วันที่ผลิต"
              type="date"
              icon={<Calendar size={16} />}
              value={prodDate}
              onChange={(e) => setProdDate(e.target.value)}
            />
            <ModalInput
              label="รหัสสินค้า"
              icon={<Package size={16} />}
              value={displayDetail?.productCode ?? ""}
              readOnly
            />
            <ModalInput
              label="Job No."
              value={displayDetail?.jobNo ?? ""}
              readOnly
            />
            <div className="grid grid-cols-2 gap-4">
              <div className={form.field}>
                <label className={form.label}>เครื่องจักร</label>
                <select
                  className={form.select}
                  value={machineId}
                  onChange={(e) => setMachineId(e.target.value)}
                >
                  <option value="">-- เลือกเครื่องจักร --</option>
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.machineCode}{m.machineName ? ` (${m.machineName})` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div className={form.field}>
                <label className={form.label}>กะผลิต</label>
                <select
                  className={form.select}
                  value={shiftId}
                  onChange={(e) => setShiftId(e.target.value)}
                >
                  <option value="">-- เลือกกะ --</option>
                  {shifts.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <ModalInput
                label="เวลาเริ่ม"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
              <ModalInput
                label="เวลาสิ้นสุด"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>
        )}

        {activeModal === "quality standards" && (
          <div className="space-y-4">
            <ModalInput
              label="รหัสวัตถุดิบหลัก (Film Code)"
              icon={<Layers size={16} />}
              value={filmCode}
              onChange={(e) => setFilmCode(e.target.value)}
            />
            <div className="grid grid-cols-3 gap-3">
              <ModalInput
                label="กว้าง (mm)"
                type="number"
                value={width}
                onChange={(e) => setWidth(e.target.value)}
              />
              <ModalInput
                label="ยาว (mm)"
                type="number"
                value={length}
                onChange={(e) => setLength(e.target.value)}
              />
              <ModalInput
                label="สูง (mm)"
                type="number"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <ModalInput
                label="ความหนา (Micron)"
                type="number"
                value={thickness}
                onChange={(e) => setThickness(e.target.value)}
              />
              <ModalInput
                label="สีสินค้า"
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </div>
          </div>
        )}

        {activeModal === "production statistics" && (
          <div className="space-y-4">
            <ModalInput label="จำนวนเฟรมต่อม้วน" type="number" defaultValue="" />
            <div className="grid grid-cols-2 gap-4">
              <ModalInput label="จำนวนชิ้นต่อเฟรม" type="number" defaultValue="" />
              <ModalInput label="เวลาผลิตทั้งหมด (ชม.)" type="number" defaultValue="" />
            </div>
            <div className="flex items-center space-x-4 rounded-[2rem] border border-blue-100 bg-blue-50 p-5">
              <Monitor size={20} className="shrink-0 text-blue-600" />
              <p className="text-[11px] font-bold uppercase leading-tight tracking-tight text-blue-800">
                ระบบจะคำนวณอัตราเฉลี่ย (Rolls/Hr)
                ให้ใหม่อัตโนมัติหลังกดบันทึก
              </p>
            </div>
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
          disabled={isSaveDisabled}
          className={`${btn.base} ${btn.primary} ${btn.md} flex-1 uppercase tracking-widest disabled:opacity-40`}
        >
          <Save size={16} /> <span>Save Changes</span>
        </button>
      </div>
    </Modal>
  );
}
