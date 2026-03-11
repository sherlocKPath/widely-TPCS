"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Edit2,
  Plus,
  Settings,
  ClipboardList,
  Activity,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Edit3,
  Package,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { productionService } from "@/services/productionService";
import PageLoader from "@/components/ui/PageLoader";
import Badge from "@/components/ui/badge/Badge";
import type {
  ProductionOrderDetail,
  ProductionRecordItem,
  ProductionRollHeightItem,
} from "@/types/molding";
import EditCardModal, {
  type UpdateProductionDetailsData,
  type UpdateQualityStandardsData,
} from "./components/EditCardModal";
import AddRollModal from "./components/AddRollModal";
import MaterialListModal from "./components/MaterialListModal";
import HeightRecord from "./components/HeightRecord";
import IssuesRecord from "./components/IssuesRecord";
import GeneralIssuesRecord from "./components/GeneralIssuesRecord";
import { btn } from "@/styles/button";
import { dt } from "@/styles/dataTable";
import { usePermission } from "@/hooks/usePermission";

interface MoldingDetailContentProps {
  id: string;
}

// --- QC flag labels mapping ---
const QC_FLAGS: { key: keyof ProductionRecordItem; label: string }[] = [
  { key: "isBoxNoHole", label: "กล่องไม่มีรู" },
  { key: "isBoxNotFoldable", label: "กล่องร่องพับไม่ได้" },
  { key: "isBrittle", label: "กรอบ" },
  { key: "isSoft", label: "นิ่ม" },
  { key: "isUnevenWidth", label: "หน้ากว้างไม่เท่า" },
  { key: "isWrinkled", label: "เป็นรอยยับ" },
  { key: "isFoamStuck", label: "ม้วนโฟมติด" },
  { key: "isColorDefect", label: "สีมีปัญหา" },
  { key: "isFilmNotAdhered", label: "ฟิล์มเคลือบไม่ติด" },
  { key: "isFilmWrinkled", label: "ฟิล์มมีรอยยับ" },
  { key: "isFilmMisaligned", label: "ฟิล์มเคลือบไม่ตรง" },
  { key: "isLidClosable", label: "การปิดฝาได้" },
  { key: "isForeignObject", label: "พบสิ่งแปลกปลอม" },
];

export default function MoldingDetailContent({ id }: MoldingDetailContentProps) {
  const router = useRouter();
  const { canCreate, canEdit, canDelete } = usePermission("/production/molding");
  const [detail, setDetail] = useState<ProductionOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [expandedRoll, setExpandedRoll] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [editingRoll, setEditingRoll] = useState<ProductionRecordItem | null>(null);
  const [pendingChanges, setPendingChanges] = useState<Partial<ProductionOrderDetail>>({});
  const [isSaving, setIsSaving] = useState(false);

  const isCreateMode = detail?.mode === "create";

  const loadDetail = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await productionService.getOrderById(id);
      if (res.data.success && res.data.data) {
        setDetail(res.data.data);
      } else {
        setError("ไม่พบข้อมูล Job Order");
      }
    } catch {
      setError("เกิดข้อผิดพลาดในการโหลดข้อมูล");
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleBack = () => {
    router.push("/production/molding");
  };

  const toggleGroup = (groupKey: string) => {
    setExpandedGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };

  // Group records by LotNo + ProductionDate
  const groupedRecords = useMemo(() => {
    if (!detail?.records) return [];
    const groups: Record<string, ProductionRecordItem[]> = {};
    for (const rec of detail.records) {
      const key = `${rec.lotNo ?? "N/A"}-${rec.productionDate ?? "N/A"}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(rec);
    }
    return Object.entries(groups);
  }, [detail?.records]);

  // Totals
  const totals = useMemo(() => {
    if (!detail?.records) return { qtyA: 0, qtyB: 0, qtyDefect: 0, total: 0, weight: 0 };
    return detail.records.reduce(
      (acc, r) => ({
        qtyA: acc.qtyA + (r.qtyA ?? 0),
        qtyB: acc.qtyB + (r.qtyB ?? 0),
        qtyDefect: acc.qtyDefect + (r.qtyDefect ?? 0),
        total: acc.total + (r.qtyA ?? 0) + (r.qtyB ?? 0) + (r.qtyDefect ?? 0),
        weight: acc.weight + (r.weight ?? 0),
      }),
      { qtyA: 0, qtyB: 0, qtyDefect: 0, total: 0, weight: 0 }
    );
  }, [detail?.records]);

  // Height stats
  const heightStats = useMemo(() => {
    const heights = detail?.rollHeights ?? [];
    if (heights.length === 0) return { total: 0, min: 0, max: 0, avg: "0.0" };
    const values = heights.map((h) => Number(h.height ?? 0));
    const total = values.reduce((a, b) => a + b, 0);
    return {
      total,
      min: Math.min(...values),
      max: Math.max(...values),
      avg: (total / values.length).toFixed(1),
    };
  }, [detail?.rollHeights]);

  // Merged display view (API data + pending unsaved changes)
  const displayDetail = useMemo(
    () => (detail ? { ...detail, ...pendingChanges } : null),
    [detail, pendingChanges]
  );

  // Production hours — คำนวณจาก startTime / endTime ของ shift
  const productionHours = useMemo(() => {
    if (!displayDetail?.startTime || !displayDetail?.endTime) return null;
    const [sh, sm] = displayDetail.startTime.split(":").map(Number);
    const [eh, em] = displayDetail.endTime.split(":").map(Number);
    let mins = eh * 60 + em - (sh * 60 + sm);
    if (mins <= 0) mins += 24 * 60; // กะกลางคืน (ข้ามวัน)
    return mins / 60;
  }, [displayDetail?.startTime, displayDetail?.endTime]);

  // Rolls per hour — B / A (จำนวนม้วน ÷ เวลาผลิต)
  const rollsPerHour = useMemo(() => {
    const rollCount = detail?.records?.length ?? 0;
    if (rollCount === 0 || !productionHours || productionHours <= 0) return null;
    return (rollCount / productionHours).toFixed(2);
  }, [detail?.records?.length, productionHours]);

  // Size display — uses displayDetail to reflect pending changes immediately
  const sizeDisplay = useMemo(() => {
    if (!displayDetail) return "-";
    const parts = [displayDetail.width, displayDetail.length, displayDetail.height].filter((v) => v != null);
    return parts.length > 0 ? parts.join(" x ") + " mm" : "-";
  }, [displayDetail]);

  const handleSaveProductionDetails = (data: UpdateProductionDetailsData) => {
    setPendingChanges((prev) => ({ ...prev, ...data }));
    setActiveModal(null);
  };

  const handleSaveQualityStandards = (data: UpdateQualityStandardsData) => {
    setPendingChanges((prev) => ({ ...prev, ...data }));
    setActiveModal(null);
  };

  const handleDeleteRecord = async (rec: ProductionRecordItem) => {
    if (!confirm(`ยืนยันลบข้อมูลม้วน Seq ${rec.seq ?? ""} (Lot: ${rec.lotNo ?? "N/A"}) ?`)) return;
    try {
      const res = await productionService.deleteProductionRecord(rec.id);
      if (res.data.success) {
        toast.success("ลบข้อมูลม้วนเรียบร้อยแล้ว");
        loadDetail();
      } else {
        toast.error(res.data.message || "เกิดข้อผิดพลาด");
      }
    } catch {
      toast.error("ระบบขัดข้อง ไม่สามารถลบได้");
    }
  };

  const handleSaveAndExit = async () => {
    if (!detail?.id || detail.id === "00000000-0000-0000-0000-000000000000" || Object.keys(pendingChanges).length === 0) {
      handleBack();
      return;
    }
    try {
      setIsSaving(true);
      const merged = { ...detail, ...pendingChanges };
      await productionService.updateProductionDetails(detail.id, {
        productionDate: merged.productionDate,
        machineId: merged.machineId,
        shiftId: merged.shiftId ?? null,
        startTime: (merged.startTime ?? "").slice(0, 5),
        endTime: (merged.endTime ?? "").slice(0, 5),
        filmCode: merged.filmCode ?? null,
        width: merged.width ?? null,
        length: merged.length ?? null,
        height: merged.height ?? null,
        thickness: merged.thickness ?? null,
        color: merged.color ?? null,
      });
      handleBack();
    } catch {
      // stay on page on error
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <PageLoader />;
  }

  if (error) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4">
        <p className="text-sm text-red-500">{error}</p>
        <button
          onClick={handleBack}
          className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
        >
          กลับไปหน้ารายการ
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-65px)] flex-col overflow-hidden bg-[#f8fafc] font-sans text-slate-800">
      {/* --- 1. TOP HEADER BAR (sticky within this container) --- */}
      <div className="sticky top-0 z-30 flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-8 py-5 shadow-sm">
        <div className="flex items-center space-x-4">
          <div className={`rounded-xl p-2 text-white shadow-lg ${isCreateMode ? "bg-emerald-600 shadow-emerald-200" : "bg-indigo-600 shadow-indigo-200"}`}>
            {isCreateMode ? <Plus size={20} /> : <Activity size={20} />}
          </div>
          <div>
            <div className="flex items-center space-x-3">
              <h1 className="text-xl font-black uppercase leading-none tracking-tight text-slate-800">
                Job No :{" "}
                <span className={isCreateMode ? "text-emerald-700" : "text-indigo-700"}>
                  {detail?.jobNo ?? ""}
                </span>
              </h1>
              <Badge
                variant="light"
                color={isCreateMode ? "success" : "warning"}
                size="sm"
              >
                {isCreateMode ? "สร้างใหม่" : "แก้ไข"}
              </Badge>
            </div>
            <p className="mt-1 text-[10px] font-bold uppercase italic tracking-widest text-slate-400">
              {isCreateMode
                ? "Create New Production Record"
                : "Forming Production Detailed Record"}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleBack}
            className={`${btn.base} ${btn.secondary} ${btn.sm} uppercase`}
          >
            <ChevronLeft size={16} /> <span>กลับ</span>
          </button>
          {/* <button
            onClick={handleSaveAndExit}
            disabled={isSaving}
            className={`${btn.base} ${btn.primary} ${btn.sm} uppercase disabled:opacity-60`}
          >
            <Save size={16} /> <span>{isSaving ? "กำลังบันทึก..." : "Save & Exit"}</span>
          </button> */}
        </div>
      </div>

      <main className="mx-auto max-w-7xl flex-1 overflow-y-auto overflow-x-hidden no-scrollbar p-6 pb-20 lg:p-8 lg:pb-20">
        {/* --- 2. SUMMARY CARDS --- */}
        <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <InfoCard
            title="รายละเอียดการผลิต"
            icon={<ClipboardList size={18} className="text-blue-600" />}
            onEdit={canEdit ? () => setActiveModal("production details") : undefined}
          >
            <DetailRow label="วันที่ผลิต" value={displayDetail?.productionDate ? new Date(displayDetail.productionDate).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }) : "-"} />
            <DetailRow label="เครื่องจักร" value={displayDetail?.machineCode || "-"} isStrong />
            <DetailRow label="กะผลิต" value={displayDetail?.shift ? `กะ ${displayDetail.shift}` : "-"} />
            <DetailRow label="เวลา" value={`${(displayDetail?.startTime ?? "").slice(0, 5)} - ${(displayDetail?.endTime ?? "").slice(0, 5)} น.`} />
          </InfoCard>

          <InfoCard
            title="ข้อมูลสินค้า"
            icon={<Settings size={18} className="text-emerald-600" />}
            onEdit={canEdit ? () => setActiveModal("quality standards") : undefined}
          >
            <DetailRow label="รหัสสินค้า" value={displayDetail?.productCode || "-"} isStrong />
            <DetailRow label="ขนาด (กxยxส)" value={sizeDisplay} />
            <DetailRow
              label="ความหนา"
              value={displayDetail?.thickness != null ? `${displayDetail.thickness} mm` : "-"}
            />
            <DetailRow label="สี" value={displayDetail?.color ?? "-"} />
            <DetailRow label="รหัสฟิลม์" value={displayDetail?.filmCode ?? "-"} />
          </InfoCard>

          <InfoCard
            title="ข้อมูลการผลิต"
            icon={<Package size={18} className="text-amber-600" />}
          >
            <DetailRow label="รหัสวัตถุดิบ" value={displayDetail?.materialCode || "-"} isStrong />
            <DetailRow label="จน.ชิ้นต่อเฟรม" value={displayDetail?.molPiece != null ? `${displayDetail.molPiece} ชิ้น` : "-"} />
            <DetailRow label="เวลาในการผลิต" value={productionHours != null ? `${productionHours} ชม.` : "-"} />
            <DetailRow label="จน.ม้วนที่ได้ใน 1 ชม" value={rollsPerHour != null ? `${rollsPerHour} ม้วน` : "-"} />
          </InfoCard>
        </div>

        {/* --- 3. PRODUCTION TABLE --- */}
        <div className="mb-10">
          <div className="mb-6 flex flex-col gap-4 px-2 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h3 className="flex items-center text-xl font-black uppercase text-slate-800">
                <Activity size={24} className="mr-2 shrink-0 text-indigo-600" />
                รายละเอียดผลการขึ้นรูปรายม้วน
              </h3>
              <p className="mt-1 text-xs font-bold italic tracking-tight text-slate-400">
                แยกแสดงผลตามล็อตการผลิต (Lot Grouping)
              </p>
            </div>
            <div className="flex items-center space-x-3 shrink-0">
              <button
                onClick={() => setShowMaterialModal(true)}
                className={`${btn.base} ${btn.secondary} ${btn.md}`}
              >
                <ClipboardList size={18} /> <span>รายการเบิก</span>
              </button>
              {canCreate && (
                <button
                  onClick={() => setShowAddModal(true)}
                  disabled={isCreateMode}
                  className={`${btn.base} ${btn.primary} ${btn.md} disabled:opacity-40 disabled:cursor-not-allowed`}
                >
                  <Plus size={18} /> <span>เพิ่มข้อมูลม้วนใหม่</span>
                </button>
              )}
            </div>
          </div>

          <div className={dt.wrapper}>
            <div className={dt.scrollArea}>
              <table className={`${dt.table} min-w-[1000px]`}>
              <thead className={dt.thead}>
                <tr className="divide-x divide-slate-200">
                  <th className={dt.thCenter}>Tool</th>
                  <th className={dt.thCenter}>ม้วนที่</th>
                  <th className={dt.th}>Lot No. / Seq</th>
                  <th className={dt.thCenter}>นน.ม้วน (kg)</th>
                  <th className={dt.thCenter}>หนาก่อน/หลัง VAC</th>
                  <th className={dt.thCenter}>วันที่ผลิต</th>
                  <th className={dt.thCenter}>ผลผลิต A</th>
                  <th className={dt.thCenter}>ผลผลิต B</th>
                  <th className={dt.thCenter}>เสีย</th>
                  <th className={dt.thCenter}>รวม (Pcs)</th>
                </tr>
              </thead>
              <tbody className={dt.tbody}>
                {groupedRecords.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-6 py-12 text-center italic text-slate-400">
                      {isCreateMode
                        ? "ยังไม่มีข้อมูลการผลิต — กรุณาเพิ่มรายการม้วน"
                        : "ยังไม่มีข้อมูลการผลิต"}
                    </td>
                  </tr>
                ) : (
                  groupedRecords.map(([groupKey, records]) => {
                    const groupQtyA = records.reduce((sum, r) => sum + (r.qtyA ?? 0), 0);
                    const groupQtyB = records.reduce((sum, r) => sum + (r.qtyB ?? 0), 0);
                    const groupDefect = records.reduce((sum, r) => sum + (r.qtyDefect ?? 0), 0);
                    const groupTotal = groupQtyA + groupQtyB + groupDefect;
                    const groupWeight = records.reduce((sum, r) => sum + (r.weight ?? 0), 0);

                    const isExpanded = expandedGroups[groupKey] !== false;

                    return (
                      <React.Fragment key={groupKey}>
                        {/* Lot Header */}
                        <tr
                          onClick={() => toggleGroup(groupKey)}
                          className="cursor-pointer border-y border-indigo-100/50 bg-indigo-50/50 transition-colors hover:bg-indigo-100/50"
                        >
                          <td colSpan={10} className="px-6 py-2.5">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-4">
                                <div className="flex items-center space-x-2 rounded-lg bg-indigo-600 px-3 py-1 text-[10px] font-black uppercase text-white shadow-sm">
                                  <Package size={12} />
                                  <span>Lot: {records[0].lotNo ?? "N/A"}</span>
                                </div>
                              </div>
                              {isExpanded ? (
                                <ChevronUp size={16} className="text-indigo-400" />
                              ) : (
                                <ChevronDown size={16} className="text-indigo-400" />
                              )}
                            </div>
                          </td>
                        </tr>

                        {/* Roll Items */}
                        {isExpanded && (
                          <>
                            {records.map((rec, idx) => (
                              <React.Fragment key={rec.id}>
                                <tr
                                  className={`divide-x divide-slate-100 transition-colors hover:bg-blue-50/30 ${
                                    expandedRoll === rec.id ? "bg-indigo-50/50" : ""
                                  }`}
                                >
                                  <td className="px-6 py-4 text-center">
                                    <div className="flex justify-center space-x-2">
                                      <button
                                        onClick={() =>
                                          setExpandedRoll(expandedRoll === rec.id ? null : rec.id)
                                        }
                                        className={`${btn.base} ${btn.icon} border border-slate-200 bg-white text-slate-500 hover:text-indigo-600`}
                                      >
                                        {expandedRoll === rec.id ? (
                                          <ChevronUp size={16} />
                                        ) : (
                                          <Maximize2 size={16} />
                                        )}
                                      </button>
                                      {canEdit && (
                                        <button
                                          onClick={() => setEditingRoll(rec)}
                                          className={`${btn.base} ${btn.icon} ${btn.iconPrimary}`}
                                        >
                                          <Edit2 size={14} />
                                        </button>
                                      )}
                                      {canDelete && (
                                        <button
                                          onClick={() => handleDeleteRecord(rec)}
                                          className={`${btn.base} ${btn.icon} border border-red-200 bg-white text-red-500 hover:bg-red-50 hover:text-red-600`}
                                        >
                                          <Trash2 size={14} />
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-4 py-4 text-center font-black text-slate-400">
                                    #{idx + 1}
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="font-bold text-slate-800">{rec.lotNo ?? "-"}</div>
                                    <div className="text-[10px] font-bold uppercase italic text-slate-400">
                                      Seq : {rec.seq ?? "-"}
                                    </div>
                                  </td>
                                  <td className="bg-blue-50/20 px-6 py-4 text-center font-bold text-blue-700">
                                    {rec.weight ?? "-"}
                                  </td>
                                  <td className="px-6 py-4 text-center font-medium text-slate-500">
                                    {rec.thicknessBeforeVac ?? "-"} / {rec.thicknessAfterVac ?? "-"}
                                  </td>
                                  <td className="px-6 py-4 text-center font-bold italic text-slate-400">
                                    {rec.productionDate
                                      ? new Date(rec.productionDate).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })
                                      : "-"}
                                  </td>
                                  <td className="px-6 py-4 text-center text-base font-black text-emerald-600">
                                    {rec.qtyA ?? 0}
                                  </td>
                                  <td className="px-6 py-4 text-center text-base font-black text-orange-600">
                                    {rec.qtyB ?? 0}
                                  </td>
                                  <td className="px-6 py-4 text-center text-base font-black text-slate-600">
                                    {rec.qtyDefect ?? 0}
                                  </td>
                                  <td className="bg-slate-50/30 px-6 py-4 text-center font-black text-slate-800">
                                    {(rec.qtyA ?? 0) + (rec.qtyB ?? 0) + (rec.qtyDefect ?? 0)}
                                  </td>
                                </tr>

                                {/* QC Details */}
                                {expandedRoll === rec.id && (
                                  <IssuesRecord
                                    idx={idx}
                                    rec={rec}
                                    QC_FLAGS={QC_FLAGS}
                                  />
                                )}
                              </React.Fragment>
                            ))}

                            {/* Subtotal Row */}
                            <tr className="border-b-2 border-slate-200 bg-slate-50 font-black">
                              <td
                                colSpan={3}
                                className="px-6 py-3 text-right text-[10px] uppercase tracking-tighter text-slate-400"
                              >
                                Subtotal (Lot {records[0].lotNo ?? "N/A"})
                              </td>
                              <td className="px-6 py-3 text-center font-black text-blue-800">
                                {groupWeight.toFixed(1)}
                              </td>
                              <td colSpan={2} className="bg-slate-100/50"></td>
                              <td className="border-x border-slate-200 px-6 py-3 text-center text-sm text-emerald-600">
                                {groupQtyA.toLocaleString()}
                              </td>
                              <td className="border-x border-slate-200 px-6 py-3 text-center text-sm text-orange-600">
                                {groupQtyB.toLocaleString()}
                              </td>
                              <td className="border-x border-slate-200 px-6 py-3 text-center text-sm text-slate-500">
                                {groupDefect.toLocaleString()}
                              </td>
                              <td className="bg-indigo-50/50 px-6 py-3 text-center text-sm text-slate-900">
                                {groupTotal.toLocaleString()}
                              </td>
                            </tr>
                          </>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>

              {/* Total Footer */}
              {detail && detail.records.length > 0 && (
                <tfoot className="border-t-4 border-slate-900 bg-slate-800 text-white">
                  <tr className="divide-x divide-slate-700">
                    <td
                      colSpan={3}
                      className="px-8 py-5 text-right text-[11px] font-black uppercase tracking-widest text-slate-400"
                    >
                      Total All Lots Summation
                    </td>
                    <td className="px-6 py-5 text-center text-lg font-black text-blue-400">
                      {totals.weight.toFixed(1)}
                    </td>
                    <td colSpan={2} className="bg-slate-900/50"></td>
                    <td className="px-6 py-5 text-center text-xl font-black text-emerald-400">
                      {totals.qtyA.toLocaleString()}
                    </td>
                    <td className="px-6 py-5 text-center text-xl font-black text-orange-400">
                      {totals.qtyB.toLocaleString()}
                    </td>
                    <td className="px-6 py-5 text-center text-xl font-black text-red-400">
                      {totals.qtyDefect.toLocaleString()}
                    </td>
                    <td className="bg-indigo-600 px-6 py-5 text-center text-xl font-black text-white">
                      {totals.total.toLocaleString()}
                    </td>
                  </tr>
                </tfoot>
              )}
              </table>
            </div>
          </div>
        </div>

        {/* --- 4. PRODUCTION HEIGHT LOG --- */}
        {/* <HeightRecord
          productionOrderId={detail?.id || ""}
          rollHeights={detail ? detail.rollHeights || [] : []}
          heightStats={heightStats}
          onSaved={loadDetail}
        /> */}

        {/* --- 5. PRODUCTION ISSUES (TEXT BLOCK) --- */}
        <GeneralIssuesRecord
          productionOrderId={detail?.id || ""}
          remark={detail?.remark || null}
          onSaved={(newRemark) => {
            if (detail) setDetail({ ...detail, remark: newRemark });
          }}
        />
      </main>

      {/* --- Modals (อยู่นอก main เพื่อไม่ให้ถูก sticky header ทับ) --- */}
      {activeModal && (
        <EditCardModal
          activeModal={activeModal}
          displayDetail={displayDetail}
          sizeDisplay={sizeDisplay}
          onClose={() => setActiveModal(null)}
          onSaveProductionDetails={handleSaveProductionDetails}
          onSaveQualityStandards={handleSaveQualityStandards}
        />
      )}
      {showMaterialModal && detail?.jobOrderId && (
        <MaterialListModal
          jobOrderId={detail.jobOrderId}
          jobNo={detail.jobNo}
          onClose={() => setShowMaterialModal(false)}
        />
      )}
      {showAddModal && (
        <AddRollModal
          productionOrderId={detail?.id || ""}
          productCode={detail?.productCode || ""}
          jobOrderId={detail?.jobOrderId || id}
          jobNo={detail?.jobNo || ""}
          rollNumber={(detail?.records.length ?? 0) + 1}
          onClose={() => setShowAddModal(false)}
          onSaved={loadDetail}
        />
      )}
      {editingRoll && (
        <AddRollModal
          productionOrderId={detail?.id || ""}
          productCode={detail?.productCode || ""}
          jobOrderId={detail?.jobOrderId || id}
          jobNo={detail?.jobNo || ""}
          rollNumber={editingRoll.seq ?? 0}
          recordId={editingRoll.id}
          initialData={editingRoll}
          onClose={() => setEditingRoll(null)}
          onSaved={loadDetail}
        />
      )}
    </div>
  );
}

// --- Sub-components ---

interface InfoCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onEdit?: () => void;
}

const InfoCard: React.FC<InfoCardProps> = ({ title, icon, children, onEdit }) => (
  <div className="relative rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:shadow-md">
    <div className="mb-4 flex items-center justify-between border-b border-slate-50 pb-3">
      <div className="flex items-center space-x-3">
        {icon}
        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
          {title}
        </h4>
      </div>
      {onEdit && (
        <button
          onClick={onEdit}
          className={`${btn.base} ${btn.iconPrimary} ${btn.icon} !p-1.5`}
        >
          <Edit3 size={14} />
        </button>
      )}
    </div>
    <div className="space-y-3">{children}</div>
  </div>
);

interface DetailRowProps {
  label: string;
  value?: string | number;
  isStrong?: boolean;
  color?: string;
}

const DetailRow: React.FC<DetailRowProps> = ({
  label,
  value,
  isStrong,
  color = "text-slate-700",
}) => (
  <div className="group flex items-center justify-between">
    <span className="text-[10px] font-bold uppercase tracking-tighter text-slate-400">
      {label}
    </span>
    <span className={`text-sm font-bold ${isStrong ? "font-black" : ""} ${color}`}>
      {value || "-"}
    </span>
  </div>
);


