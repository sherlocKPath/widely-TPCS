"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Edit2, Plus, Save, ClipboardList, X, AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import DatePickerModal from "@/components/ui/datepicker/DatePickerModal";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import { productionService } from "@/services/productionService";
import { masterService } from "@/services/masterService";
import { materialService } from "@/services/materialService";
import { blockNegativeKeys, blockNonDigitKeys, validateNonNegativeNumber } from "@/lib/validationForm";
import type { ProductionRecordItem } from "@/types/molding";
import type { InventoryLotLookupDto } from "@/types/master";
import type { MaterialRequisitionItemDto } from "@/types/production";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import MaterialListModal from "./MaterialListModal";

interface AddRollModalProps {
  productionOrderId: string;
  productCode: string;
  jobMaterialCode?: string;
  jobOrderId: string;
  jobNo?: string;
  rollNumber: number;
  onClose: () => void;
  onSaved: () => void;
  initialData?: ProductionRecordItem | null;
  recordId?: string | null;
  existingRecords?: ProductionRecordItem[];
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
  jobMaterialCode,
  jobOrderId,
  jobNo,
  rollNumber,
  onClose,
  onSaved,
  initialData,
  recordId,
  existingRecords = [],
}: AddRollModalProps) {
  const isEditMode = !!recordId;

  const [lotNo, setLotNo] = useState("");
  const [seq, setSeq] = useState("");
  const [productionDate, setProductionDate] = useState("");
  const [rollQty, setRollQty] = useState("1");
  const [weight, setWeight] = useState("");
  const [thicknessBeforeVac, setThicknessBeforeVac] = useState("");
  const [thicknessAfterVac, setThicknessAfterVac] = useState("");
  const [qtyA, setQtyA] = useState("");
  const [qtyB, setQtyB] = useState("");
  const [qtyDefect, setQtyDefect] = useState("");
  const [qcFlags, setQcFlags] = useState<QcFlags>(EMPTY_QC_FLAGS);
  const [isSaving, setIsSaving] = useState(false);
  const [prodDateWarning, setProdDateWarning] = useState("");
  const [overLimitConfirm, setOverLimitConfirm] = useState<string | null>(null);

  // Material code combobox state
  const [materialItems, setMaterialItems] = useState<MaterialRequisitionItemDto[]>([]);
  const [selectedMaterialCode, setSelectedMaterialCode] = useState("");
  const [selectedLocationCode, setSelectedLocationCode] = useState("");

  // Material list modal state
  const [showMaterialModal, setShowMaterialModal] = useState(false);

  // Material production date (looked up from material requisition)
  const [materialProductionDate, setMaterialProductionDate] = useState<string | null>(null);

  // Lot No. state
  const [lots, setLots] = useState<InventoryLotLookupDto[]>([]);
  const [isLotsLoading, setIsLotsLoading] = useState(false);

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
      setIsLotsLoading(false);
      return;
    }
    // In edit mode, wait for materialItems to load before fetching lots
    if (isEditMode && materialItems.length === 0) {
      setIsLotsLoading(true);
      return;
    }
    // Wait for locationCode to be resolved from material requisition before loading
    if (!selectedLocationCode && uniqueMaterials.some((m) => m.materialCode === selectedMaterialCode && m.locationCode)) {
      setIsLotsLoading(true);
      return;
    }
    setIsLotsLoading(true);
    masterService
      .getInventoryLotLookup(selectedMaterialCode, selectedLocationCode || undefined)
      .then((res) => {
        if (res.data.success && res.data.data) setLots(res.data.data);
      })
      .catch(console.error)
      .finally(() => setIsLotsLoading(false));
  }, [selectedMaterialCode, selectedLocationCode, uniqueMaterials, isEditMode, materialItems]);

  // Attempt to lock and pre-fill material code if not explicitly selected by user yet
  useEffect(() => {
    if (!selectedMaterialCode && uniqueMaterials.length > 0) {
      // Find matching material from job order default
      const mainMat = uniqueMaterials.find((m) => m.materialCode === jobMaterialCode);
      if (mainMat) {
        setSelectedMaterialCode(mainMat.materialCode);
        setSelectedLocationCode(mainMat.locationCode || "");
      } else {
        // Fallback to first available material
        setSelectedMaterialCode(uniqueMaterials[0].materialCode);
        setSelectedLocationCode(uniqueMaterials[0].locationCode || "");
      }
    }
  }, [uniqueMaterials, selectedMaterialCode, jobMaterialCode]);

  // In edit mode, look up locationCode from material requisition once materialItems are loaded
  useEffect(() => {
    if (!selectedLocationCode && selectedMaterialCode && uniqueMaterials.length > 0) {
      const matched = uniqueMaterials.find((m) => m.materialCode === selectedMaterialCode);
      if (matched) {
        setSelectedLocationCode(matched.locationCode || "");
      }
    }
  }, [uniqueMaterials, selectedMaterialCode, selectedLocationCode]);

  // Validate material production date against material requisition
  useEffect(() => {
    if (!materialProductionDate || !selectedMaterialCode || !lotNo) {
      setProdDateWarning("");
      return;
    }
    const matchedItem = materialItems.find(
      (item) =>
        item.materialCode === selectedMaterialCode && item.lotNo === lotNo
    );
    if (matchedItem?.productionDate) {
      const matDate = matchedItem.productionDate.slice(0, 10);
      const inputDate = materialProductionDate.slice(0, 10);
      if (matDate !== inputDate) {
        const formatted = new Date(matDate).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        });
        setProdDateWarning(
          `วันที่ผลิตวัตถุดิบไม่ตรงกับรายการเบิก (${formatted})`
        );
      } else {
        setProdDateWarning("");
      }
    } else {
      setProdDateWarning("");
    }
  }, [materialProductionDate, selectedMaterialCode, lotNo, materialItems]);

  // Pre-fill form in edit mode
  useEffect(() => {
    if (initialData) {
      setLotNo(initialData.lotNo ?? "");
      if (initialData.materialCode) {
        setSelectedMaterialCode(initialData.materialCode);
      }
      setMaterialProductionDate(initialData.materialProductionDate ?? null);
      setSeq(initialData.seq?.toString() ?? "");
      setProductionDate(initialData.productionDate ?? "");
      setRollQty(initialData.rollQty?.toString() ?? "1");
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

  const doSave = async () => {
    setOverLimitConfirm(null);
    setIsSaving(true);
    try {
      const payload = {
        lotNo: lotNo || null,
        materialCode: selectedMaterialCode || null,
        materialProductionDate: materialProductionDate || null,
        rollQty: rollQty !== "" ? Number(rollQty) : null,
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

  const handleSave = async () => {
    // ── ตรวจสอบฟิลด์ที่จำเป็น ──
    const missing: string[] = [];
    if (!selectedMaterialCode) missing.push("รหัสวัตถุดิบ");
    if (!lotNo.trim()) missing.push("Lot No.");
    if (!materialProductionDate) missing.push("วันที่ผลิตวัตถุดิบ");
    if (missing.length > 0) {
      toast.error(`กรุณากรอก ${missing.join(", ")} ให้ครบถ้วน`);
      return;
    }

    // ── ตรวจสอบ SEQ ซ้ำในกลุ่มเดียวกัน (materialCode + lotNo + materialProductionDate) ──
    if (seq) {
      const sameGroupRecords = existingRecords.filter(
        (r) =>
          r.materialCode === selectedMaterialCode &&
          r.lotNo === lotNo &&
          r.materialProductionDate?.slice(0, 10) === materialProductionDate?.slice(0, 10) &&
          r.id !== recordId // ไม่เทียบกับตัวเอง (กรณี edit)
      );
      if (sameGroupRecords.some((r) => r.seq === Number(seq))) {
        toast.error(`SEQ ${seq} ซ้ำกับม้วนอื่นในกลุ่มเดียวกัน กรุณาระบุ SEQ ใหม่`);
        return;
      }
    }

    // ── ตรวจสอบค่าติดลบ (safety-net สำหรับ Mobile) ──
    const negativeChecks = [
      validateNonNegativeNumber(seq, "SEQ"),
      validateNonNegativeNumber(weight, "น้ำหนักม้วน"),
      validateNonNegativeNumber(thicknessBeforeVac, "ความหนาก่อน VAC"),
      validateNonNegativeNumber(thicknessAfterVac, "ความหนาหลัง VAC"),
      validateNonNegativeNumber(qtyA, "ผลผลิต A"),
      validateNonNegativeNumber(qtyB, "ผลผลิต B"),
      validateNonNegativeNumber(qtyDefect, "เสีย"),
    ];
    const firstError = negativeChecks.find((msg) => msg !== null);
    if (firstError) {
      toast.error(firstError);
      return;
    }

    // ── ตรวจสอบจำนวนม้วน (ต้องอยู่ระหว่าง 0 ถึง 1) ──
    if (rollQty !== "") {
      const rq = Number(rollQty);
      if (isNaN(rq) || rq < 0 || rq > 1) {
        toast.error("จำนวนม้วนต้องเป็นค่าระหว่าง 0 ถึง 1");
        return;
      }
    }

    // ── ตรวจสอบจำนวนม้วนรวม เทียบกับยอดเบิกวัตถุดิบของ Lot นั้น ──
    const reqItems = materialItems.filter(
      (item) => item.materialCode === selectedMaterialCode && item.lotNo === lotNo,
    );
    const withdrawnQty =
      Math.round(
        reqItems.reduce((sum, item) => sum + (item.amount ?? 0), 0) * 100,
      ) / 100;
    if (reqItems.length > 0 && withdrawnQty > 0) {
      const usedByOthers = existingRecords
        .filter(
          (r) =>
            r.materialCode === selectedMaterialCode &&
            r.lotNo === lotNo &&
            r.id !== recordId,
        )
        .reduce((sum, r) => sum + (r.rollQty ?? 0), 0);
      const totalUsed =
        Math.round(
          (usedByOthers + (rollQty !== "" ? Number(rollQty) : 0)) * 100,
        ) / 100;
      if (totalUsed > withdrawnQty) {
        // เกินยอดเบิก → เตือนให้ยืนยันก่อน (ไม่ block — ยืนยันแล้วบันทึกต่อได้)
        setOverLimitConfirm(
          `จำนวนม้วนรวมของ Lot ${lotNo} จะเป็น ${totalUsed.toFixed(2)} ม้วน ซึ่งเกินยอดเบิก (${withdrawnQty} ม้วน)`,
        );
        return;
      }
    }

    await doSave();
  };

  const totalQty = (Number(qtyA) || 0) + (Number(qtyB) || 0);

  return (
    <Modal isOpen={true} onClose={onClose} showCloseButton={false} disableClickOutside={true} className="max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
        <h3 className="flex items-center text-lg font-black tracking-tight uppercase">
          {isEditMode ? (
            <Edit2 size={18} className="mr-2" />
          ) : (
            <Plus size={18} className="mr-2" />
          )}
          {isEditMode ? `แก้ไขข้อมูลม้วนที่ ${rollNumber}` : `บันทึกข้อมูลม้วนที่ ${rollNumber}`}
        </h3>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setShowMaterialModal(true)}
            className="flex items-center gap-1.5 rounded-lg bg-white/20 px-3 py-1.5 text-xs font-bold transition hover:bg-white/30"
          >
            <ClipboardList size={14} />
            <span>รายการเบิก</span>
          </button>
          <button
            onClick={onClose}
            className="rounded-full p-2 transition-colors hover:bg-white/20"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="grid max-h-[75vh] grid-cols-1 gap-8 overflow-y-auto p-10 md:grid-cols-3">
        {/* Column 1: วัตถุดิบและสเปค */}
        <div className="space-y-5">
          <h4 className="border-b pb-2 text-sm font-black uppercase text-blue-700">
            วัตถุดิบและสเปค
          </h4>

          {/* รหัสวัตถุดิบ — Select */}
          <div className={form.field}>
            <label className={form.label}>รหัสวัตถุดิบ *</label>
            <Select
              disabled={isEditMode}
              value={selectedMaterialCode ? `${selectedMaterialCode}|${selectedLocationCode}` : undefined}
              onValueChange={(v) => {
                const [matCode, locCode] = v.split("|");
                setSelectedMaterialCode(matCode);
                setSelectedLocationCode(locCode ?? "");
                // Reset lot when material changes
                setLotNo("");
                setLots([]);
                setMaterialProductionDate(null);
              }}
            >
              <SelectTrigger className={isEditMode ? "bg-slate-100 opacity-70 cursor-not-allowed" : ""}>
                <SelectValue placeholder="เลือกรหัสวัตถุดิบ..." />
              </SelectTrigger>
              <SelectContent>
                {selectedMaterialCode && !uniqueMaterials.find((m) => m.materialCode === selectedMaterialCode && (m.locationCode || "") === selectedLocationCode) && (
                  <SelectItem value={`${selectedMaterialCode}|${selectedLocationCode}`}>
                    {selectedMaterialCode} {selectedLocationCode ? `(${selectedLocationCode})` : ""}
                  </SelectItem>
                )}
                {uniqueMaterials.map((mat, idx) => (
                  <SelectItem
                    key={`${mat.materialCode}-${mat.locationCode ?? ""}-${idx}`}
                    value={`${mat.materialCode}|${mat.locationCode ?? ""}`}
                  >
                    {mat.materialCode}
                    {mat.locationCode && (
                      <span className="ml-1 text-muted-foreground">({mat.locationCode})</span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Lot No. — Select */}
          <div className={form.field}>
            <label className={form.label}>Lot No. *</label>
            {isLotsLoading ? (
              <div className="flex h-10 items-center gap-2 rounded-md border border-input bg-slate-50 px-3 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>กำลังโหลด Lot No....</span>
              </div>
            ) : (
              <Select
                value={lotNo || undefined}
                onValueChange={(v) => setLotNo(v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="เลือก Lot No...." />
                </SelectTrigger>
                <SelectContent>
                  {lotNo && !lots.find((l) => l.lotNo === lotNo) && (
                    <SelectItem value={lotNo}>{lotNo}</SelectItem>
                  )}
                  {lots.map((lot, idx) => (
                    <SelectItem key={`${lot.lotNo}-${idx}`} value={lot.lotNo}>
                      {lot.lotNo}
                      {lot.currentStockQty != null && (
                        <span className="ml-1 text-muted-foreground">
                          (คงเหลือ {lot.currentStockQty})
                        </span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className={form.field}>
            <label className={form.label}>SEQ</label>
            <Input
              type="number"
              min="0"
              value={seq}
              onChange={(e) => setSeq(e.target.value)}
              onKeyDown={blockNonDigitKeys}
              placeholder="ลำดับ"
            />
          </div>
          <div className={form.field}>
            <label className={form.label}>วันที่ผลิตวัตถุดิบ *</label>
            <DatePickerModal
              value={materialProductionDate || ""}
              onSelect={(v) => setMaterialProductionDate(v)}
              placeholder="เลือกวันที่ผลิตวัตถุดิบ"
              maxDate={new Date()}
            />
            {prodDateWarning && (
              <p className="mt-1 flex items-center gap-1 text-xs text-amber-600">
                <AlertTriangle size={12} />
                {prodDateWarning}
              </p>
            )}
          </div>
          <div className={form.field}>
            <label className={form.label}>จำนวนม้วน</label>
            <Input
              type="number"
              min="0"
              max="1"
              step="0.01"
              value={rollQty}
              onChange={(e) => {
                const v = e.target.value;
                if (v === "") {
                  setRollQty("");
                  return;
                }
                if (!/^\d*\.?\d{0,2}$/.test(v)) return;
                if (Number(v) > 1) return;
                setRollQty(v);
              }}
              onKeyDown={blockNegativeKeys}
              placeholder="0.00"
            />
          </div>
          <div className={form.field}>
            <label className={form.label}>น้ำหนักม้วน (KG)</label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              onKeyDown={blockNegativeKeys}
              placeholder="0.00"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className={form.field}>
              <label className={form.label}>ความหนาก่อน VAC</label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={thicknessBeforeVac}
                onChange={(e) => setThicknessBeforeVac(e.target.value)}
                onKeyDown={blockNegativeKeys}
                placeholder="0.00"
              />
            </div>
            <div className={form.field}>
              <label className={form.label}>ความหนาหลัง VAC</label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={thicknessAfterVac}
                onChange={(e) => setThicknessAfterVac(e.target.value)}
                onKeyDown={blockNegativeKeys}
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
                min="0"
                value={qtyA}
                onChange={(e) => setQtyA(e.target.value)}
                onKeyDown={blockNonDigitKeys}
                placeholder="0"
              />
            </div>
            <div className={form.field}>
              <label className={form.label}>ผลผลิต B</label>
              <Input
                type="number"
                min="0"
                value={qtyB}
                onChange={(e) => setQtyB(e.target.value)}
                onKeyDown={blockNonDigitKeys}
                placeholder="0"
              />
            </div>
            <div className={form.field}>
              <label className={form.label}>เสีย</label>
              <Input
                type="number"
                min="0"
                value={qtyDefect}
                onChange={(e) => setQtyDefect(e.target.value)}
                onKeyDown={blockNonDigitKeys}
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
      <div className="flex justify-end space-x-3 border-t border-slate-200 bg-slate-50 p-6 dark:border-gray-700 dark:bg-gray-800">
        <button
          onClick={onClose}
          className={`${btn.base} ${btn.md} ${btn.secondary} uppercase`}
        >
          ยกเลิก
        </button>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className={`${btn.base} ${btn.md} ${btn.primary} px-8 uppercase`}
        >
          <Save size={16} className="mr-2" />
          <span>{isSaving ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</span>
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

      {/* Over-requisition Confirm Modal */}
      <Modal
        isOpen={overLimitConfirm !== null}
        onClose={() => setOverLimitConfirm(null)}
        showCloseButton={false}
        className="max-w-sm"
        disableClickOutside={true}
      >
        <div className="p-6 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-500 dark:bg-amber-900/20 dark:text-amber-400">
            <AlertTriangle size={32} />
          </div>
          <h3 className="mb-2 text-lg font-bold text-slate-800 dark:text-white">
            จำนวนม้วนเกินยอดเบิก
          </h3>
          <p className="mb-2 text-sm text-slate-500 dark:text-gray-400">
            {overLimitConfirm}
            <br />
            ต้องการบันทึกต่อหรือไม่?
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              onClick={() => setOverLimitConfirm(null)}
              disabled={isSaving}
              className={`${btn.base} ${btn.md} ${btn.secondary} w-full`}
            >
              ยกเลิก
            </button>
            <button
              onClick={() => doSave()}
              disabled={isSaving}
              className={`${btn.base} ${btn.md} ${btn.primary} w-full`}
            >
              ยืนยัน
            </button>
          </div>
        </div>
      </Modal>
    </Modal>
  );
}
