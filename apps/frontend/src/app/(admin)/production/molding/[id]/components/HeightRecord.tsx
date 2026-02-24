import React, { useState } from "react";
import { Clock, Edit, Edit2, Plus, X, Save } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";

interface HeightStatItemProps {
  label: string;
  value: string | number;
  color: string;
}

const HeightStatItem: React.FC<HeightStatItemProps> = ({ label, value, color }) => (
  <div className={`flex flex-col items-center justify-center rounded-2xl p-4 ${color}`}>
    <span className="mb-0.5 text-[10px] font-black uppercase tracking-widest opacity-70">
      {label}
    </span>
    <span className="text-xl font-black">{value}</span>
  </div>
);

interface RollHeight {
  id: string;
  indexNo?: number | null;
  height?: number | null;
}

interface HeightStats {
  total: number;
  min: number;
  max: number;
  avg: string;
}

import { productionService } from "@/services/productionService";
import { toast } from "sonner";

interface MoldingHeightRecordProps {
  productionOrderId: string;
  rollHeights: RollHeight[];
  heightStats: HeightStats;
  onSaved?: () => void;
}

export default function HeightRecord({ productionOrderId, rollHeights, heightStats, onSaved }: MoldingHeightRecordProps) {
  // Prototype state
  const [showHeightModal, setShowHeightModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const DEFAULT_45 = Array(45).fill(0);

  const displayHeights = rollHeights?.length > 0
    ? Array.from({ length: 45 }, (_, i) => rollHeights.find((h) => h.indexNo === i + 1)?.height || 0)
    : DEFAULT_45;

  const [tempHeights, setTempHeights] = useState<number[]>([]);

  const displayStats = rollHeights?.length > 0
    ? heightStats
    : {
        total: displayHeights.reduce((a, b) => a + b, 0),
        min: Math.min(...displayHeights),
        max: Math.max(...displayHeights),
        avg: (displayHeights.reduce((a, b) => a + b, 0) / (displayHeights.length || 1)).toFixed(1),
      };

  const handleOpenHeightModal = () => {
    setTempHeights([...displayHeights]);
    setShowHeightModal(true);
  };

  const handleSaveHeights = async () => {
    if (!productionOrderId || productionOrderId === "00000000-0000-0000-0000-000000000000") {
      toast.error("ไม่สามารถบันทึกได้ โปรดทำรายการบันทึก Production Order ก่อน");
      return;
    }

    try {
      setIsSaving(true);
      const heightsPayload = tempHeights
        .map((h, i) => ({ indexNo: i + 1, height: h }))
        .filter(h => h.height > 0);

      const res = await productionService.saveRollHeights({
        productionOrderId,
        heights: heightsPayload,
      });

      if (res.data.success) {
        toast.success("บันทึกความสูงเรียบร้อยแล้ว");
        setShowHeightModal(false);
        if (onSaved) onSaved();
      } else {
        toast.error(res.data.message || "เกิดข้อผิดพลาด");
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "ระบบขัดข้อง");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="mb-8 overflow-hidden rounded-[2.5rem] border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-10 py-6">
          <div className="flex items-center space-x-3 text-sm font-black uppercase tracking-tight text-slate-800">
            <Clock size={20} className="text-blue-600" />
            <span>บันทึกความสูงของตั้งงาน (Every 100 Frames)</span>
          </div>
          <button
            onClick={handleOpenHeightModal}
            className={`${btn.base} ${btn.primary} ${btn.sm}`}
          >
            <Edit size={16} />
          </button>
        </div>
        <div className="space-y-8 p-10">
          <div className="grid grid-cols-5 gap-3 md:grid-cols-10">
            {displayHeights.map((val, i) => (
              <div
                key={i}
                className="flex flex-col items-center rounded-2xl border border-slate-100 bg-gray-50 p-3 shadow-sm"
              >
                <span className="mb-1 text-[9px] font-black uppercase text-slate-400">
                  Set {i + 1}
                </span>
                <span className="text-sm font-black text-blue-600">{val}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-8 text-center md:grid-cols-4">
            <HeightStatItem
              label="รวมทั้งหมด"
              value={displayStats.total}
              color="bg-slate-800 text-white"
            />
            <HeightStatItem
              label="ต่ำสุด (Min)"
              value={displayStats.min}
              color="bg-red-50 border border-red-100 text-red-600"
            />
            <HeightStatItem
              label="สูงสุด (Max)"
              value={displayStats.max}
              color="bg-emerald-50 border border-emerald-100 text-emerald-600"
            />
            <HeightStatItem
              label="เฉลี่ย (Avg)"
              value={displayStats.avg}
              color="bg-blue-600 text-white shadow-lg shadow-blue-100"
            />
          </div>
        </div>
      </div>

      {/* --- MODAL: กำหนดตั้งความสูง --- */}
      <Modal isOpen={showHeightModal} onClose={() => setShowHeightModal(false)} showCloseButton={false} className="max-w-4xl border-none !p-0">
        <div className="flex items-center justify-between bg-brand-500 p-6 text-white rounded-t-[20px]">
          <div className="flex items-center space-x-3">
            <div className="rounded-2xl bg-white/20 p-2 text-white">
              <Edit2 size={22} />
            </div>
            <h3 className="font-black uppercase tracking-tight">
              กำหนดตั้งความสูง
            </h3>
          </div>
          <button
            onClick={() => setShowHeightModal(false)}
            className="rounded-full p-2 hover:bg-white/20"
          >
            <X size={20} />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-8">
          <div className="mb-4 grid grid-cols-5 gap-4 md:grid-cols-8">
            {tempHeights.map((val, idx) => (
              <div key={idx} className={form.field}>
                <label className={form.label}>
                  ตั้งที่ {idx + 1}
                </label>
                <input
                  type="number"
                  className={`${form.input} px-3 py-2 text-center font-bold text-blue-600`}
                  value={val}
                  onChange={(e) => {
                    const newArr = [...tempHeights];
                    newArr[idx] = Number(e.target.value);
                    setTempHeights(newArr);
                  }}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end space-x-4 border-t border-slate-100 bg-slate-50 p-6 rounded-b-[20px]">
          <button
            onClick={() => setShowHeightModal(false)}
            className={`${btn.base} ${btn.ghost} ${btn.md}`}
          >
            ยกเลิก
          </button>
          <button
            onClick={handleSaveHeights}
            disabled={isSaving}
            className={`${btn.base} ${btn.primary} ${btn.md} px-8 disabled:opacity-50`}
          >
            <Save size={16} />
            <span>{isSaving ? "กำลังบันทึก..." : "บันทึกความสูง"}</span>
          </button>
        </div>
      </Modal>
    </>
  );
}
