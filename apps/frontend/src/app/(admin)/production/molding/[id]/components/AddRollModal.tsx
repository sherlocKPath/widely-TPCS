"use client";

import React, { useState } from "react";
import { Plus, Save } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import ModalInput from "./ModalInput";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";

interface AddRollModalProps {
  rollNumber: number;
  onClose: () => void;
}

const QC_ISSUES = [
  "กล่องไม่มีรู",
  "กล่องร่องพับไม่ได้",
  "กรอบ",
  "นิ่ม",
  "หน้ากว้างไม่เท่า",
  "เป็นรอยยับ",
  "ม้วนโฟมติด",
  "สีมีปัญหา",
  "ฟิล์มเคลือบไม่ติด",
  "ฟิล์มมีรอยยับ",
  "ฟิล์มเคลือบไม่ตรง",
  "การปิดฝาได้",
  "พบสิ่งแปลกปลอม",
];

export default function AddRollModal({ rollNumber, onClose }: AddRollModalProps) {
  const [formData, setFormData] = useState({ yieldA: 0, yieldB: 0 });

  return (
    <Modal isOpen={true} onClose={onClose} showCloseButton={false} className="max-w-4xl border-none !p-0">
        {/* Header */}
        <div className="flex items-center justify-between bg-brand-500 p-6 text-white rounded-t-[20px]">
          <div className="flex items-center space-x-3">
            <Plus className="rounded-lg bg-white/20 p-1.5" />
            <h3 className="font-black uppercase tracking-tight">
              บันทึกข้อมูลม้วนที่ {rollNumber}
            </h3>
          </div>
        </div>

        {/* Body */}
        <div className="grid max-h-[75vh] grid-cols-1 gap-8 overflow-y-auto p-10 md:grid-cols-3">
          {/* Column 1: วัตถุดิบและสเปค */}
          <div className="space-y-5">
            <h4 className="border-b pb-2 text-sm font-black uppercase text-blue-700">
              วัตถุดิบและสเปค
            </h4>
            <ModalInput label="Lot No." defaultValue="" />
            <ModalInput label="SEQ (ลำดับ)" type="number" defaultValue="" />
            <ModalInput label="วันที่ผลิต" type="date" defaultValue="" />
            <ModalInput label="น้ำหนักม้วน (KG)" type="number" defaultValue="" />
            <div className="grid grid-cols-2 gap-3">
              <ModalInput label="ความหนาก่อน VAC" type="number" defaultValue="" />
              <ModalInput label="ความหนาหลัง VAC" type="number" defaultValue="" />
            </div>
          </div>

          {/* Column 2: ปัญหาที่พบ (QC) */}
          <div className="space-y-4">
            <h4 className="border-b pb-2 text-sm font-black uppercase text-red-600">
              ปัญหาที่พบ (QC)
            </h4>
            <div className="grid grid-cols-1 gap-2">
              {QC_ISSUES.map((issue) => (
                <label
                  key={issue}
                  className="flex cursor-pointer items-center space-x-3 rounded-xl border border-transparent bg-slate-50 p-2.5 transition-all hover:border-red-200"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                  />
                  <span className="text-[11px] font-bold uppercase tracking-tighter text-slate-600">
                    {issue}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Column 3: สรุปยอดม้วน */}
          <div className="h-fit space-y-6 rounded-[2rem] border border-slate-200 bg-slate-50 p-6 shadow-inner">
            <h4 className="border-b border-slate-200 pb-3 text-center text-xs font-black uppercase tracking-widest text-slate-800">
              สรุปผลผลิตม้วนนี้
            </h4>

            <div className="space-y-4">
              <div className={form.field}>
                <label className={form.label}>ผลผลิต A</label>
                <input
                  type="number"
                  className={form.input}
                  value={formData.yieldA}
                  onChange={(e) =>
                    setFormData({ ...formData, yieldA: Number(e.target.value) })
                  }
                />
              </div>
              <div className={form.field}>
                <label className={form.label}>ผลผลิต B</label>
                <input
                  type="number"
                  className={form.input}
                  value={formData.yieldB}
                  onChange={(e) =>
                    setFormData({ ...formData, yieldB: Number(e.target.value) })
                  }
                />
              </div>
              <ModalInput label="เสีย (SCRAP)" type="number" defaultValue="" />
            </div>

            {/* ผลรวมอัตโนมัติ */}
            <div className="border-t border-slate-200 pt-6">
              <label className="ml-1 text-[10px] font-black uppercase tracking-[0.15em] text-indigo-500">
                ผลผลิตรวม TOTAL (A+B)
              </label>
              <div className="group relative mt-2">
                <input
                  readOnly
                  type="text"
                  className="w-full cursor-default rounded-3xl border-none bg-indigo-600 p-5 text-center text-2xl font-black text-white shadow-lg shadow-indigo-100 outline-none"
                  value={(
                    Number(formData.yieldA || 0) +
                    Number(formData.yieldB || 0)
                  ).toLocaleString()}
                />
              </div>
              <p className="mt-3 text-center text-[9px] font-bold uppercase italic tracking-tighter text-slate-400">
                * ระบบจะคำนวณยอดรวมชิ้นงานให้อัตโนมัติ
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end space-x-4 border-t border-slate-200 bg-slate-50 p-6 rounded-b-[20px]">
          <button
            onClick={onClose}
            className={`${btn.base} ${btn.ghost} ${btn.md} uppercase tracking-widest`}
          >
            ยกเลิก
          </button>
          <button className={`${btn.base} ${btn.primary} ${btn.md} px-10`}>
            <Save size={18} /> <span>ยืนยันบันทึกข้อมูล</span>
          </button>
        </div>
    </Modal>
  );
}
