import React from "react";
import {
  Save,
  Settings,
  Clock,
  ClipboardList,
  X,
  Package,
  Calendar,
  Layers,
  Monitor,
} from "lucide-react";
import Portal from "@/components/Portal";
import ModalInput from "./ModalInput";
import type { ProductionOrderDetail } from "@/types/molding";

interface EditCardModalProps {
  activeModal: string;
  detail: ProductionOrderDetail | null;
  sizeDisplay: string;
  onClose: () => void;
}

export default function EditCardModal({
  activeModal,
  detail,
  sizeDisplay,
  onClose,
}: EditCardModalProps) {
  return (
    <Portal>
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-[2.5rem] bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-50 bg-brand-500 p-8 text-white">
          <div className="flex items-center space-x-3">
            {activeModal === "production details" && <ClipboardList size={22} />}
            {activeModal === "quality standards" && <Settings size={22} />}
            {activeModal === "production statistics" && <Clock size={22} />}
            <h3 className="text-lg font-black uppercase tracking-tight">
              Edit {activeModal}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 transition-colors hover:bg-white/20"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="space-y-6 p-10">
          {activeModal === "production details" && (
            <div className="space-y-4">
              <ModalInput
                label="วันที่ผลิต"
                type="date"
                icon={<Calendar size={16} />}
                defaultValue={detail?.productionDate ?? ""}
              />
              <ModalInput
                label="รหัสสินค้า"
                icon={<Package size={16} />}
                defaultValue={detail?.productCode ?? ""}
              />
              <div className="grid grid-cols-2 gap-4">
                <ModalInput
                  label="Job No."
                  defaultValue={detail?.jobNo ?? ""}
                />
                <div className="space-y-1">
                  <label className="ml-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
                    เครื่องจักร
                  </label>
                  <select className="w-full cursor-pointer rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm font-bold outline-none focus:ring-4 focus:ring-blue-500/10">
                    <option>{detail?.machineCode ?? "-"}</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeModal === "quality standards" && (
            <div className="space-y-4">
              <ModalInput
                label="รหัสวัตถุดิบหลัก"
                icon={<Layers size={16} />}
                defaultValue={detail?.filmCode ?? ""}
              />
              <ModalInput
                label="ขนาด (กว้าง x ยาว x สูง)"
                defaultValue={sizeDisplay !== "-" ? sizeDisplay : ""}
              />
              <div className="grid grid-cols-2 gap-4">
                <ModalInput
                  label="ความหนา (Micron)"
                  type="number"
                  defaultValue={detail?.thickness?.toString() ?? ""}
                />
                <ModalInput
                  label="สีสินค้า"
                  defaultValue={detail?.color ?? ""}
                />
              </div>
            </div>
          )}

          {activeModal === "production statistics" && (
            <div className="space-y-4">
              <ModalInput
                label="จำนวนเฟรมต่อม้วน"
                type="number"
                defaultValue=""
              />
              <div className="grid grid-cols-2 gap-4">
                <ModalInput
                  label="จำนวนชิ้นต่อเฟรม"
                  type="number"
                  defaultValue=""
                />
                <ModalInput
                  label="เวลาผลิตทั้งหมด (ชม.)"
                  type="number"
                  defaultValue=""
                />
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
        <div className="flex space-x-4 border-t bg-slate-50 p-8 font-sans">
          <button
            onClick={onClose}
            className="flex-1 py-4 text-xs font-black uppercase tracking-widest text-slate-400 transition-all hover:text-slate-600"
          >
            ยกเลิก
          </button>
          <button className="flex flex-1 items-center justify-center space-x-2 rounded-2xl border-b-4 border-black bg-brand-500 py-4 text-xs font-black uppercase tracking-widest text-white shadow-xl transition-all hover:bg-blue-600 active:scale-95">
            <Save size={16} /> <span>Save Changes</span>
          </button>
        </div>
      </div>
    </div>
    </Portal>
  );
}
