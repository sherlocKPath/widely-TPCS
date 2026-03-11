"use client";

import React, { useState, useEffect } from "react";
import { Save, Clock, AlertCircle, X } from "lucide-react";
import axios from "axios";
import { Modal } from "@/components/ui/modal";
import DatePickerModal from "@/components/ui/datepicker/DatePickerModal";
import { masterService } from "@/services/masterService";
import { productionService } from "@/services/productionService";
import type { ShiftLookupItem, MachineLookupItem } from "@/types/master";
import type { JobOrderItem } from "@/types/production";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
    new Date().toISOString().split("T")[0],
  );
  const [shifts, setShifts] = useState<ShiftLookupItem[]>([]);
  const [machines, setMachines] = useState<MachineLookupItem[]>([]);
  const [shiftId, setShiftId] = useState<number | null>(null);
  const [machineId, setMachineId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

  const handleSave = async () => {
    if (!productionDate || !shiftId || !machineId) return;
    try {
      setIsSaving(true);
      setErrorMessage(null);
      const res = await productionService.createOrder({
        jobOrderId: jobOrder.id,
        shiftId: shiftId,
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

  const isSaveDisabled = !productionDate || !shiftId || !machineId || isSaving;

  return (
    <Modal
      isOpen
      onClose={onClose}
      showCloseButton={false}
      className="max-w-lg border-none !p-0"
    >
      {/* Header */}
      <div className="relative flex items-center justify-between rounded-t-[20px] border-b border-slate-50 bg-emerald-600 p-8 text-white">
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
        <button
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-2 transition-colors hover:bg-white/20"
        >
          <X size={20} />
        </button>
      </div>

      {/* Body */}
      <div className="space-y-5 p-8">
        {/* วันที่ผลิต */}
        <div className={form.field}>
          <label className={form.label}>
            วันที่ผลิต <span className="text-red-500">*</span>
          </label>
          <DatePickerModal
            value={productionDate}
            onSelect={(v) => setProductionDate(v)}
            placeholder="เลือกวันที่ผลิต"
            maxDate={new Date()}
          />
        </div>

        {/* กะผลิต — Select */}
        <div className={form.field}>
          <label className={form.label}>
            กะผลิต <span className="text-red-500">*</span>
          </label>
          <Select
            value={shiftId ? String(shiftId) : undefined}
            onValueChange={(v) => setShiftId(Number(v))}
          >
            <SelectTrigger>
              <SelectValue placeholder="เลือกกะผลิต..." />
            </SelectTrigger>
            <SelectContent>
              {shifts.map((s) => (
                <SelectItem key={s.id} value={String(s.id)}>
                  {s.name}{" "}
                  <span className="text-muted-foreground">
                    ({s.startTime.slice(0, 5)} - {s.endTime.slice(0, 5)})
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* เครื่องจักร — Select */}
        <div className={form.field}>
          <label className={form.label}>
            เครื่องจักร <span className="text-red-500">*</span>
          </label>
          <Select
            value={machineId ? String(machineId) : undefined}
            onValueChange={(v) => setMachineId(Number(v))}
          >
            <SelectTrigger>
              <SelectValue placeholder="เลือกเครื่องจักร..." />
            </SelectTrigger>
            <SelectContent>
              {machines.map((m) => (
                <SelectItem key={m.id} value={String(m.id)}>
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
      <div className="flex space-x-4 rounded-b-[20px] border-t bg-slate-50 p-6">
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
