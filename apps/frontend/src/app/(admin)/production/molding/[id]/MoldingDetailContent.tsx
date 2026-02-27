"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Edit2,
  Plus,
  Settings,
  Clock,
  ClipboardList,
  Activity,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Edit3,
  Package,
  Save,
} from "lucide-react";
import { productionService } from "@/services/productionService";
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
import HeightRecord from "./components/HeightRecord";
import IssuesRecord from "./components/IssuesRecord";
import GeneralIssuesRecord from "./components/GeneralIssuesRecord";
import { btn } from "@/styles/button";
import { dt } from "@/styles/dataTable";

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
  const [detail, setDetail] = useState<ProductionOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [expandedRoll, setExpandedRoll] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRoll, setEditingRoll] = useState<ProductionRecordItem | null>(null);
  const [pendingChanges, setPendingChanges] = useState<Partial<ProductionOrderDetail>>({});
  const [isSaving, setIsSaving] = useState(false);

  const isCreateMode = detail?.mode === "create";

  const loadDetail = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      // เรียก API ผ่าน jobOrderId → backend จะตัดสินใจ mode (create/edit) ให้
      const res = await productionService.getOrderByJobOrderId(id);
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
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-sm text-gray-500">กำลังโหลดข้อมูล...</p>
      </div>
    );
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
            <ChevronLeft size={16} /> <span>กลับหน้าหลัก</span>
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

      <main className="mx-auto max-w-7xl flex-1 overflow-y-auto no-scrollbar p-6 pb-20 lg:p-8 lg:pb-20">
        {/* --- 2. SUMMARY CARDS --- */}
        <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <InfoCard
            title="Production Details"
            icon={<ClipboardList size={18} className="text-blue-600" />}
            onEdit={() => setActiveModal("production details")}
          >
            <DetailRow label="วันที่ผลิต" value={displayDetail?.productionDate ?? "-"} />
            <DetailRow label="รหัสสินค้า" value={displayDetail?.productCode ?? "-"} isStrong />
            <DetailRow label="ชื่อสินค้า" value={displayDetail?.productName ?? "-"} />
            <DetailRow label="Job No." value={displayDetail?.jobNo ?? "-"} isStrong />
            <DetailRow label="จำนวนสั่งผลิต" value={displayDetail?.orderQty ? `${displayDetail.orderQty.toLocaleString()} ชิ้น` : "-"} isStrong />
            {!isCreateMode && (
              <>
                <DetailRow
                  label="รหัสเครื่องจักร"
                  value={`${displayDetail?.machineCode ?? "-"} (${displayDetail?.machineName ?? ""})`}
                  color="text-indigo-600"
                  isStrong
                />
                <DetailRow label="กะผลิต" value={displayDetail?.shift ? `กะ ${displayDetail.shift}` : "-"} />
                <DetailRow label="เวลา" value={`${displayDetail?.startTime ?? ""} - ${displayDetail?.endTime ?? ""} น.`} />
              </>
            )}
          </InfoCard>

          <InfoCard
            title="Quality Standards"
            icon={<Settings size={18} className="text-emerald-600" />}
            onEdit={() => setActiveModal("quality standards")}
          >
            {isCreateMode ? (
              <div className="flex min-h-[120px] items-center justify-center">
                <p className="text-xs italic text-slate-400">
                  ยังไม่มีข้อมูล — รอบันทึกการผลิต
                </p>
              </div>
            ) : (
              <>
                <DetailRow label="ขนาด (กxยxส)" value={sizeDisplay} />
                <DetailRow
                  label="ความหนา"
                  value={displayDetail?.thickness != null ? `${displayDetail.thickness} micron` : "-"}
                  isStrong
                />
                <DetailRow label="สีสินค้า" value={displayDetail?.color ?? "-"} />
                <DetailRow label="รหัสฟิล์ม" value={displayDetail?.filmCode ?? "-"} />
              </>
            )}
          </InfoCard>

          <InfoCard
            title="Production Statistics"
            icon={<Clock size={18} className="text-blue-600" />}
            onEdit={() => setActiveModal("production statistics")}
          >
            {isCreateMode ? (
              <div className="flex min-h-[120px] items-center justify-center">
                <p className="text-xs italic text-slate-400">
                  ยังไม่มีข้อมูลการผลิต
                </p>
              </div>
            ) : (
              <div className="space-y-4 pt-1">
                <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <span className="text-[11px] font-bold uppercase tracking-tight text-slate-500">
                    จำนวนม้วนทั้งหมด
                  </span>
                  <span className="text-sm font-black text-slate-700">
                    {detail?.records.length ?? 0}{" "}
                    <span className="text-[10px] font-normal text-slate-400">ม้วน</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="mb-1 text-[9px] font-bold uppercase text-slate-400">ผลผลิต A</p>
                    <p className="text-sm font-black text-emerald-600">{totals.qtyA.toLocaleString()}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="mb-1 text-[9px] font-bold uppercase text-slate-400">ผลผลิต B</p>
                    <p className="text-sm font-black text-orange-600">{totals.qtyB.toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-2xl bg-blue-600 p-4 shadow-lg shadow-blue-100">
                  <div>
                    <p className="text-[10px] font-black uppercase leading-none tracking-widest text-blue-100">
                      ผลผลิตรวม (A+B+เสีย)
                    </p>
                    <p className="mt-1 text-[9px] italic text-blue-200">Total Production Output</p>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-black leading-none text-white">
                      {totals.total.toLocaleString()}
                    </span>
                    <p className="mt-1 text-center text-[10px] font-bold uppercase text-blue-100">Pcs</p>
                  </div>
                </div>
              </div>
            )}
          </InfoCard>
        </div>

        {/* --- 3. PRODUCTION TABLE --- */}
        <div className="mb-10">
          <div className="mb-6 flex items-end justify-between px-2">
            <div>
              <h3 className="flex items-center text-xl font-black uppercase text-slate-800">
                <Activity size={24} className="mr-2 text-indigo-600" />
                รายละเอียดผลการขึ้นรูปรายม้วน
              </h3>
              <p className="mt-1 text-xs font-bold italic tracking-tight text-slate-400">
                แยกแสดงผลตามล็อตการผลิต (Lot Grouping)
              </p>
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              disabled={isCreateMode}
              className={`${btn.base} ${btn.primary} ${btn.md} disabled:opacity-40 disabled:cursor-not-allowed`}
            >
              <Plus size={18} /> <span>เพิ่มข้อมูลม้วนใหม่</span>
            </button>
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
                                      <button
                                        onClick={() => setEditingRoll(rec)}
                                        className={`${btn.base} ${btn.icon} ${btn.iconPrimary}`}
                                      >
                                        <Edit2 size={14} />
                                      </button>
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
                                    {rec.productionDate ?? "-"}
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
          onSaved={loadDetail}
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
      {showAddModal && (
        <AddRollModal
          productionOrderId={detail?.id || ""}
          rollNumber={(detail?.records.length ?? 0) + 1}
          onClose={() => setShowAddModal(false)}
          onSaved={loadDetail}
        />
      )}
      {editingRoll && (
        <AddRollModal
          productionOrderId={detail?.id || ""}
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


