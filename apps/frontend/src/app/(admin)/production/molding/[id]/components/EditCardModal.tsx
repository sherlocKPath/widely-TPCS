import React from "react";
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
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";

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
                <div className={form.field}>
                  <label className={form.label}>เครื่องจักร</label>
                  <select className={form.select}>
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
        <div className="flex space-x-4 border-t bg-slate-50 p-6 rounded-b-[20px]">
          <button
            onClick={onClose}
            className={`${btn.base} ${btn.ghost} ${btn.md} flex-1 uppercase tracking-widest`}
          >
            ยกเลิก
          </button>
          <button className={`${btn.base} ${btn.primary} ${btn.md} flex-1 uppercase tracking-widest`}>
            <Save size={16} /> <span>Save Changes</span>
          </button>
        </div>
    </Modal>
  );
}
