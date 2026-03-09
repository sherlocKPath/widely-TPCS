"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Edit2, Plus, Save, ChevronsUpDown, Check, ClipboardList } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import FlatpickrDateInput from "@/components/ui/datepicker/FlatpickrDateInput";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import { productionService } from "@/services/productionService";
import { masterService } from "@/services/masterService";
import { materialService } from "@/services/materialService";
import type { ProductionRecordItem } from "@/types/molding";
import type { InventoryLotLookupDto } from "@/types/master";
import type { MaterialRequisitionItemDto } from "@/types/production";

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
import MaterialListModal from "./MaterialListModal";

interface AddRollModalProps {
  productionOrderId: string;
  productCode: string;
  jobOrderId: string;
  jobNo?: string;
  rollNumber: number;
  onClose: () => void;
  onSaved: () => void;
  initialData?: ProductionRecordItem | null;
  recordId?: string | null;
}

const QC_ISSUES: { label: string; key: keyof QcFlags }[] = [
  { label: "กล่องไม่มีรู", key: "isBoxNoHole" },
  { label: "กล่องร่องพับไม่ได้", key: "isBoxNotFoldable" },
  { label: "กรอบ", key: "isBrittle" },
  { label: "นิ่ม", key: "isSoft" },
  { label: "หน้ากว้างไม่เท่า", key: "isUnevenWidth" },
  { label: "เป็นรอยยับ", key: "isWrinkled" },
  { label: "ม้วนโฟมติด", key: "isFoamStuck" },
  { label: "สีมีปัญหา", key: "isColorDefect" },
  { label: "ฟิล์มเคลือบไม่ติด", key: "isFilmNotAdhered" },
  { label: "ฟิล์มมีรอยยับ", key: "isFilmWrinkled" },
  { label: "ฟิล์มเคลือบไม่ตรง", key: "isFilmMisaligned" },
  { label: "การปิดฝาได้", key: "isLidClosable" },
  { label: "พบสิ่งแปลกปลอม", key: "isForeignObject" },
];

interface QcFlags {
  isBoxNoHole: boolean;
  isBoxNotFoldable: boolean;
  isBrittle: boolean;
  isSoft: boolean;
  isUnevenWidth: boolean;
  isWrinkled: boolean;
  isFoamStuck: boolean;
  isColorDefect: boolean;
  isFilmNotAdhered: boolean;
  isFilmWrinkled: boolean;
  isFilmMisaligned: boolean;
  isLidClosable: boolean;
  isForeignObject: boolean;
}

const EMPTY_QC_FLAGS: QcFlags = {
  isBoxNoHole: false,
  isBoxNotFoldable: false,
  isBrittle: false,
  isSoft: false,
  isUnevenWidth: false,
  isWrinkled: false,
  isFoamStuck: false,
  isColorDefect: false,
  isFilmNotAdhered: false,
  isFilmWrinkled: false,
  isFilmMisaligned: false,
  isLidClosable: false,
  isForeignObject: false,
};

export default function AddRollModal({
  productionOrderId,
  productCode,
  jobOrderId,
  jobNo,
  rollNumber,
  onClose,
  onSaved,
  initialData,
  recordId,
}: AddRollModalProps) {
  const isEditMode = !!recordId;

  const [lotNo, setLotNo] = useState("");
  const [seq, setSeq] = useState("");
  const [productionDate, setProductionDate] = useState("");
  const [weight, setWeight] = useState("");
  const [thicknessBeforeVac, setThicknessBeforeVac] = useState("");
  const [thicknessAfterVac, setThicknessAfterVac] = useState("");
  const [qtyA, setQtyA] = useState("");
  const [qtyB, setQtyB] = useState("");
  const [qtyDefect, setQtyDefect] = useState("");
  const [qcFlags, setQcFlags] = useState<QcFlags>(EMPTY_QC_FLAGS);
  const [isSaving, setIsSaving] = useState(false);

  // Material code combobox state
  const [materialItems, setMaterialItems] = useState<MaterialRequisitionItemDto[]>([]);
  const [selectedMaterialCode, setSelectedMaterialCode] = useState("");
  const [selectedLocationCode, setSelectedLocationCode] = useState("");
  const [materialPopoverOpen, setMaterialPopoverOpen] = useState(false);

  // Material list modal state
  const [showMaterialModal, setShowMaterialModal] = useState(false);

  // Lot No. combobox state
  const [lots, setLots] = useState<InventoryLotLookupDto[]>([]);
  const [lotPopoverOpen, setLotPopoverOpen] = useState(false);

  // Unique material + location combinations from material requisition items
  const uniqueMaterials = useMemo(() => {
    const seen = new Set<string>();
    const result: { materialCode: string; locationCode: string | null }[] = [];
    for (const item of materialItems) {
      if (!item.materialCode) continue;
      const key = `${item.materialCode}|${item.locationCode ?? ""}`;
      if (!seen.has(key)) {
        seen.add(key);
        result.push({ materialCode: item.materialCode, locationCode: item.locationCode });
      }
    }
    return result;
  }, [materialItems]);

  // Load material requisition items
  useEffect(() => {
    if (!jobOrderId) return;
    materialService
      .getDetail(jobOrderId)
      .then((res) => {
        if (res.data.success && res.data.data) {
          setMaterialItems(res.data.data.items);
        }
      })
      .catch(console.error);
  }, [jobOrderId]);

  // Load lots when material code or location changes
  useEffect(() => {
    if (!selectedMaterialCode) {
      setLots([]);
      return;
    }
    masterService
      .getInventoryLotLookup(selectedMaterialCode, selectedLocationCode || undefined)
      .then((res) => {
        if (res.data.success && res.data.data) setLots(res.data.data);
      })
      .catch(console.error);
  }, [selectedMaterialCode, selectedLocationCode]);

  // Pre-fill form in edit mode
  useEffect(() => {
    if (initialData) {
      setLotNo(initialData.lotNo ?? "");
      setSeq(initialData.seq?.toString() ?? "");
      setProductionDate(initialData.productionDate ?? "");
      setWeight(initialData.weight?.toString() ?? "");
      setThicknessBeforeVac(initialData.thicknessBeforeVac?.toString() ?? "");
      setThicknessAfterVac(initialData.thicknessAfterVac?.toString() ?? "");
      setQtyA(initialData.qtyA?.toString() ?? "");
      setQtyB(initialData.qtyB?.toString() ?? "");
      setQtyDefect(initialData.qtyDefect?.toString() ?? "");
      setQcFlags({
        isBoxNoHole: initialData.isBoxNoHole ?? false,
        isBoxNotFoldable: initialData.isBoxNotFoldable ?? false,
        isBrittle: initialData.isBrittle ?? false,
        isSoft: initialData.isSoft ?? false,
        isUnevenWidth: initialData.isUnevenWidth ?? false,
        isWrinkled: initialData.isWrinkled ?? false,
        isFoamStuck: initialData.isFoamStuck ?? false,
        isColorDefect: initialData.isColorDefect ?? false,
        isFilmNotAdhered: initialData.isFilmNotAdhered ?? false,
        isFilmWrinkled: initialData.isFilmWrinkled ?? false,
        isFilmMisaligned: initialData.isFilmMisaligned ?? false,
        isLidClosable: initialData.isLidClosable ?? false,
        isForeignObject: initialData.isForeignObject ?? false,
      });
    }
  }, [initialData]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = {
        lotNo: lotNo || null,
        seq: seq !== "" ? Number(seq) : null,
        productionDate: productionDate || null,
        shift: null,
        weight: weight !== "" ? Number(weight) : null,
        thicknessBeforeVac: thicknessBeforeVac !== "" ? Number(thicknessBeforeVac) : null,
        thicknessAfterVac: thicknessAfterVac !== "" ? Number(thicknessAfterVac) : null,
        qtyA: qtyA !== "" ? Number(qtyA) : null,
        qtyB: qtyB !== "" ? Number(qtyB) : null,
        qtyDefect: qtyDefect !== "" ? Number(qtyDefect) : null,
        defectRemark: null,
        ...qcFlags,
      };

      let res;
      if (isEditMode && recordId) {
        res = await productionService.updateProductionRecord(recordId, payload);
      } else {
        res = await productionService.createProductionRecord(productionOrderId, payload);
      }

      if (res.data.success) {
        toast.success(isEditMode ? "แก้ไขข้อมูลม้วนเรียบร้อยแล้ว" : "บันทึกข้อมูลม้วนเรียบร้อยแล้ว");
        onSaved();
        onClose();
      } else {
        toast.error(res.data.message || "เกิดข้อผิดพลาด");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr?.response?.data?.message || "ระบบขัดข้อง");
    } finally {
      setIsSaving(false);
    }
  };

  const selectedLot = lots.find((l) => l.lotNo === lotNo);
  const totalQty = (Number(qtyA) || 0) + (Number(qtyB) || 0);

  return (
    <Modal isOpen={true} onClose={onClose} showCloseButton={false} className="max-w-4xl border-none !p-0">
      {/* Header */}
      <div className="flex items-center justify-between bg-brand-500 p-6 text-white rounded-t-[20px]">
        <div className="flex items-center space-x-3">
          {isEditMode ? (
            <Edit2 className="rounded-lg bg-white/20 p-1.5" />
          ) : (
            <Plus className="rounded-lg bg-white/20 p-1.5" />
          )}
          <h3 className="font-black uppercase tracking-tight">
            {isEditMode ? `แก้ไขข้อมูลม้วนที่ ${rollNumber}` : `บันทึกข้อมูลม้วนที่ ${rollNumber}`}
          </h3>
        </div>
        <button
          onClick={() => setShowMaterialModal(true)}
          className="flex items-center gap-1.5 rounded-lg bg-white/20 px-3 py-1.5 text-xs font-bold transition hover:bg-white/30"
        >
          <ClipboardList size={14} />
          <span>รายการเบิก</span>
        </button>
      </div>

      {/* Body */}
      <div className="grid max-h-[75vh] grid-cols-1 gap-8 overflow-y-auto p-10 md:grid-cols-3">
        {/* Column 1: วัตถุดิบและสเปค */}
        <div className="space-y-5">
          <h4 className="border-b pb-2 text-sm font-black uppercase text-blue-700">
            วัตถุดิบและสเปค
          </h4>

          {/* รหัสวัตถุดิบ — Combobox */}
          <div className={form.field}>
            <label className={form.label}>รหัสวัตถุดิบ</label>
            <Popover open={materialPopoverOpen} onOpenChange={setMaterialPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={materialPopoverOpen}
                  className="w-full justify-between font-normal text-slate-800"
                >
                  {selectedMaterialCode ? (
                    <span>
                      {selectedMaterialCode}
                      {selectedLocationCode && (
                        <span className="ml-1 text-gray-400">({selectedLocationCode})</span>
                      )}
                    </span>
                  ) : (
                    "เลือกรหัสวัตถุดิบ..."
                  )}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverPortal>
                <PopoverContent className="w-80 p-0" side="bottom">
                  <Command>
                    <CommandInput placeholder="ค้นหารหัสวัตถุดิบ..." />
                    <CommandList>
                      <CommandEmpty>ไม่พบข้อมูลวัตถุดิบ</CommandEmpty>
                      <CommandGroup>
                        {uniqueMaterials.map((mat, idx) => {
                          const isSelected =
                            selectedMaterialCode === mat.materialCode &&
                            selectedLocationCode === (mat.locationCode ?? "");
                          return (
                            <CommandItem
                              key={`${mat.materialCode}-${mat.locationCode ?? ""}-${idx}`}
                              value={`${mat.materialCode} ${mat.locationCode ?? ""}`}
                              onSelect={() => {
                                if (isSelected) {
                                  setSelectedMaterialCode("");
                                  setSelectedLocationCode("");
                                } else {
                                  setSelectedMaterialCode(mat.materialCode);
                                  setSelectedLocationCode(mat.locationCode ?? "");
                                }
                                setMaterialPopoverOpen(false);
                                // Reset lot when material changes
                                setLotNo("");
                                setLots([]);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  isSelected ? "opacity-100" : "opacity-0"
                                )}
                              />
                              <span className="font-bold">{mat.materialCode}</span>
                              {mat.locationCode && (
                                <span className="ml-auto text-xs text-emerald-600">
                                  {mat.locationCode}
                                </span>
                              )}
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </PopoverPortal>
            </Popover>
          </div>

          {/* Lot No. — Combobox (Popover + Command) */}
          <div className={form.field}>
            <label className={form.label}>Lot No.</label>
            <Popover open={lotPopoverOpen} onOpenChange={setLotPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={lotPopoverOpen}
                  className="w-full justify-between font-normal text-slate-800"
                >
                  {selectedLot ? (
                    <span>
                      {selectedLot.lotNo}
                      {selectedLot.currentStockQty != null && (
                        <span className="ml-1 text-gray-400">
                          (คงเหลือ {selectedLot.currentStockQty})
                        </span>
                      )}
                    </span>
                  ) : lotNo ? (
                    <span>{lotNo}</span>
                  ) : (
                    "เลือก Lot No...."
                  )}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverPortal>
                <PopoverContent className="w-80 p-0" side="bottom">
                  <Command>
                    <CommandInput placeholder="ค้นหา Lot No...." />
                    <CommandList>
                      <CommandEmpty>ไม่พบข้อมูล Lot</CommandEmpty>
                      <CommandGroup>
                        {lots.map((lot, idx) => (
                          <CommandItem
                            key={`${lot.lotNo}-${idx}`}
                            value={`${lot.lotNo} ${idx}`}
                            onSelect={() => {
                              setLotNo(lotNo === lot.lotNo ? "" : lot.lotNo);
                              setLotPopoverOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                lotNo === lot.lotNo ? "opacity-100" : "opacity-0"
                              )}
                            />
                            <span className="font-bold">{lot.lotNo}</span>
                            {lot.currentStockQty != null && (
                              <span className="ml-auto text-xs text-emerald-600">
                                คงเหลือ {lot.currentStockQty}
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

          <div className={form.field}>
            <label className={form.label}>SEQ (ลำดับ)</label>
            <Input
              type="number"
              value={seq}
              onChange={(e) => setSeq(e.target.value)}
              placeholder="ลำดับ"
            />
          </div>
          <div className={form.field}>
            <label className={form.label}>วันที่ผลิต</label>
            <FlatpickrDateInput
              name="productionDate"
              value={productionDate}
              onChange={(_name, value) => setProductionDate(value)}
              maxDate={new Date().toISOString().split("T")[0]}
            />
          </div>
          <div className={form.field}>
            <label className={form.label}>น้ำหนักม้วน (KG)</label>
            <Input
              type="number"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className={form.field}>
              <label className={form.label}>ความหนาก่อน VAC</label>
              <Input
                type="number"
                value={thicknessBeforeVac}
                onChange={(e) => setThicknessBeforeVac(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div className={form.field}>
              <label className={form.label}>ความหนาหลัง VAC</label>
              <Input
                type="number"
                value={thicknessAfterVac}
                onChange={(e) => setThicknessAfterVac(e.target.value)}
                placeholder="0.00"
              />
            </div>
          </div>
        </div>

        {/* Column 2: ปัญหาที่พบ (QC) */}
        <div className="space-y-4">
          <h4 className="border-b pb-2 text-sm font-black uppercase text-red-600">
            ปัญหาที่พบ (QC)
          </h4>
          <div className="grid grid-cols-1 gap-2">
            {QC_ISSUES.map(({ label, key }) => (
              <label
                key={key}
                className={`flex cursor-pointer items-center space-x-3 rounded-xl border p-2.5 transition-all ${
                  qcFlags[key]
                    ? "border-red-300 bg-red-50"
                    : "border-transparent bg-slate-50 hover:border-red-200"
                }`}
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                  checked={qcFlags[key]}
                  onChange={(e) =>
                    setQcFlags((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                />
                <span className="text-[11px] font-bold uppercase tracking-tighter text-slate-600">
                  {label}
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
              <Input
                type="number"
                value={qtyA}
                onChange={(e) => setQtyA(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className={form.field}>
              <label className={form.label}>ผลผลิต B</label>
              <Input
                type="number"
                value={qtyB}
                onChange={(e) => setQtyB(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className={form.field}>
              <label className={form.label}>เสีย</label>
              <Input
                type="number"
                value={qtyDefect}
                onChange={(e) => setQtyDefect(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          {/* ผลรวมอัตโนมัติ */}
          <div className="border-t border-slate-200 pt-6">
            <label className="ml-1 text-[10px] font-black uppercase tracking-[0.15em] text-indigo-500">
              ผลผลิตรวม
            </label>
            <div className="group relative mt-2">
              <input
                readOnly
                type="text"
                className="w-full cursor-default rounded-3xl border-none bg-indigo-600 p-5 text-center text-2xl font-black text-white shadow-lg shadow-indigo-100 outline-none"
                value={totalQty.toLocaleString()}
              />
            </div>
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
        <button
          onClick={handleSave}
          disabled={isSaving}
          className={`${btn.base} ${btn.primary} ${btn.md} px-10 disabled:opacity-60`}
        >
          <Save size={18} /> <span>{isSaving ? "กำลังบันทึก..." : "บันทึก"}</span>
        </button>
      </div>

      {/* Material List Modal */}
      {showMaterialModal && jobOrderId && (
        <MaterialListModal
          jobOrderId={jobOrderId}
          jobNo={jobNo || ""}
          onClose={() => setShowMaterialModal(false)}
        />
      )}
    </Modal>
  );
}
