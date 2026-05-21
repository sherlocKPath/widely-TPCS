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
  Layers,
  ListTree,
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
import { Modal } from "@/components/ui/modal";
import type {
  ProductionOrderDetail,
  ProductionRecordItem,
  ProductionRollHeightItem,
  ProductionOrderDeleteInfo,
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
  const [isSaving, setIsSaving] = useState(false);

  // Delete Modal State (ลบรายม้วน)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProductionRecordItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Delete whole production order (header) state
  const [showDeleteOrder, setShowDeleteOrder] = useState(false);
  const [deleteOrderInfo, setDeleteOrderInfo] = useState<ProductionOrderDeleteInfo | null>(null);
  const [confirmOrderJobNo, setConfirmOrderJobNo] = useState("");
  const [deleteOrderLoading, setDeleteOrderLoading] = useState(false);

  const isCreateMode = detail?.mode === "create";
  const isReadOnly = detail?.statusCode === "COMPLETED";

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
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/production/molding");
    }
  };

  const toggleGroup = (groupKey: string) => {
    setExpandedGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };

  // Group records by LotNo + MaterialCode + MaterialProductionDate
  const groupedRecords = useMemo(() => {
    if (!detail?.records) return [];
    const groups: Record<string, ProductionRecordItem[]> = {};
    for (const rec of detail.records) {
      const key = `${rec.lotNo ?? "N/A"}|${rec.materialCode ?? "N/A"}|${rec.materialProductionDate ?? "N/A"}`;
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
        total: acc.total + (r.qtyA ?? 0) + (r.qtyB ?? 0),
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

  // Display view
  const displayDetail = detail;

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

  const handleSaveProductionDetails = async (data: UpdateProductionDetailsData) => {
    if (!detail?.id) return;
    try {
      setIsSaving(true);
      await productionService.updateProductionDetails(detail.id, {
        productionDate: data.productionDate,
        machineId: data.machineId,
        shiftId: data.shiftId ?? null,
        startTime: (data.startTime ?? "").slice(0, 5),
        endTime: (data.endTime ?? "").slice(0, 5),
        // Preserve existing standards
        filmCode: detail.filmCode ?? null,
        width: detail.width ?? null,
        length: detail.length ?? null,
        height: detail.height ?? null,
        thickness: detail.thickness ?? null,
        color: detail.color ?? null,
      });
      toast.success("แก้ไขรายละเอียดการผลิตเรียบร้อยแล้ว");
      setActiveModal(null);
      await loadDetail();
    } catch {
      toast.error("เกิดข้อผิดพลาดในการแก้ไขข้อมูล");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveQualityStandards = async (data: UpdateQualityStandardsData) => {
    if (!detail?.id) return;
    try {
      setIsSaving(true);
      await productionService.updateProductionDetails(detail.id, {
        // Preserve existing production details
        productionDate: detail.productionDate,
        machineId: detail.machineId,
        shiftId: detail.shiftId ?? null,
        startTime: (detail.startTime ?? "").slice(0, 5),
        endTime: (detail.endTime ?? "").slice(0, 5),
        // Updated standards
        filmCode: data.filmCode ?? null,
        width: data.width ?? null,
        length: data.length ?? null,
        height: data.height ?? null,
        thickness: data.thickness ?? null,
        color: data.color ?? null,
      });
      toast.success("แก้ไขข้อมูลสินค้าเรียบร้อยแล้ว");
      setActiveModal(null);
      await loadDetail();
    } catch {
      toast.error("เกิดข้อผิดพลาดในการแก้ไขข้อมูล");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteClick = (rec: ProductionRecordItem) => {
    setDeleteTarget(rec);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteLoading(true);
      const res = await productionService.deleteProductionRecord(deleteTarget.id);
      if (res.data.success) {
        toast.success("ลบข้อมูลม้วนเรียบร้อยแล้ว");
        setShowDeleteConfirm(false);
        setDeleteTarget(null);
        loadDetail();
      } else {
        toast.error(res.data.message || "เกิดข้อผิดพลาด");
      }
    } catch {
      toast.error("ระบบขัดข้อง ไม่สามารถลบได้");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleDeleteOrderClick = async () => {
    setDeleteOrderInfo(null);
    setConfirmOrderJobNo("");
    setShowDeleteOrder(true);
    try {
      const res = await productionService.getOrderDeleteInfo(id);
      if (res.data.success && res.data.data) setDeleteOrderInfo(res.data.data);
    } catch {
      /* เช็คไม่ได้ก็ยังลบได้ แค่ไม่มีคำเตือน downstream */
    }
  };

  const handleDeleteOrderConfirm = async () => {
    try {
      setDeleteOrderLoading(true);
      const res = await productionService.deleteProductionOrder(id);
      if (res.data.success) {
        toast.success("ลบรายการขึ้นรูปเรียบร้อยแล้ว");
        router.push("/production/molding");
      } else {
        toast.error(res.data.message || "เกิดข้อผิดพลาด");
      }
    } catch (err) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr?.response?.data?.message || "ระบบขัดข้อง ไม่สามารถลบได้");
    } finally {
      setDeleteOrderLoading(false);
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
    <div className="pb-20 font-sans text-slate-800 bg-[#f8fafc]">
      <main className="mx-auto max-w-7xl px-4 pt-4 md:px-6 lg:px-8">
        {/* --- 1. PAGE TITLE + BACK --- */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className={isCreateMode ? "text-emerald-600 dark:text-emerald-400" : "text-blue-600 dark:text-blue-400"}>
              {isCreateMode ? <Plus size={24} /> : <Layers size={24} />}
            </span>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-xl font-bold tracking-tight text-slate-800 dark:text-white">
                  บันทึกขึ้นรูปสินค้า Job No :{" "}
                  <span className={isCreateMode ? "text-emerald-600 dark:text-emerald-400" : "text-brand-600 dark:text-brand-400"}>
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
              {/* <p className="mt-1 text-[10px] font-bold uppercase italic tracking-widest text-slate-400">
                {isCreateMode
                  ? "Create New Production Record"
                  : "Forming Production Detailed Record"}
              </p> */}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canDelete && !isReadOnly && (
              <button
                onClick={handleDeleteOrderClick}
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-600 shadow-sm transition hover:bg-red-100 active:scale-95 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30"
              >
                <Trash2 size={16} /> <span>ลบรายการขึ้นรูป</span>
              </button>
            )}
            {canDelete && !isReadOnly && (
              <div aria-hidden className="mx-1 h-8 w-px bg-gray-200 dark:bg-gray-700" />
            )}
            <button
              onClick={handleBack}
              className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-600 shadow-sm transition hover:bg-gray-50 active:scale-95 dark:border-gray-700 dark:bg-white/[0.05] dark:text-gray-300"
            >
              <ChevronLeft size={18} /> <span>กลับ</span>
            </button>
          </div>
        </div>

        {isReadOnly && (
          <div className="mb-4 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-400">
            <AlertTriangle size={18} className="shrink-0" />
            <span>
              Job นี้ปิดงานแล้ว (ผลิตเสร็จ) — โหมดอ่านอย่างเดียว
              หากต้องการแก้ไข กรุณาเปลี่ยน <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs dark:bg-amber-900/40">finish_flag</code> ใน ERP เป็น 0 ก่อน
            </span>
          </div>
        )}

        {/* --- 2. SUMMARY CARDS --- */}
        <div className="mb-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <InfoCard
            title="รายละเอียดการผลิต"
            icon={<ClipboardList size={18} className="text-blue-600" />}
            onEdit={canEdit && !isReadOnly ? () => setActiveModal("production details") : undefined}
          >
            <DetailRow label="วันที่ผลิต" value={displayDetail?.productionDate ? new Date(displayDetail.productionDate).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }) : "-"} />
            <DetailRow label="เครื่องจักร" value={displayDetail?.machineCode || "-"} isStrong />
            <DetailRow label="กะผลิต" value={displayDetail?.shift ? `กะ ${displayDetail.shift}` : "-"} />
            <DetailRow label="เวลา" value={`${(displayDetail?.startTime ?? "").slice(0, 5)} - ${(displayDetail?.endTime ?? "").slice(0, 5)} น.`} />
          </InfoCard>

          <InfoCard
            title="ข้อมูลสินค้า"
            icon={<Settings size={18} className="text-emerald-600" />}
            onEdit={canEdit && !isReadOnly ? () => setActiveModal("quality standards") : undefined}
          >
            <DetailRow label="รหัสสินค้า" value={displayDetail?.productCode || "-"} isStrong />
            <DetailRow label="ขนาด (กxยxส)" value={sizeDisplay} />
            <DetailRow
              label="ความหนา"
              value={displayDetail?.thickness != null ? `${displayDetail.thickness} mm` : "-"}
            />
            <DetailRow label="สี" value={displayDetail?.color ?? "-"} />
            <DetailRow label="รหัสฟิล์ม" value={displayDetail?.filmCode ?? "-"} />
          </InfoCard>

          <InfoCard
            title="ข้อมูลการผลิต"
            icon={<Package size={18} className="text-amber-600" />}
          >
            <DetailRow label="รหัสวัตถุดิบ" value={displayDetail?.materialCode || "-"} isStrong />
            <DetailRow label="จน.ชิ้นต่อเฟรม" value={displayDetail?.molPiece != null ? `${displayDetail.molPiece} ชิ้น` : "-"} />
            <DetailRow label="เวลาในการผลิต" value={productionHours != null ? `${productionHours.toFixed(2)} ชม.` : "-"} />
            <DetailRow label="จน.ม้วนที่ได้ใน 1 ชม" value={rollsPerHour != null ? `${rollsPerHour} ม้วน` : "-"} />
          </InfoCard>
        </div>

        {/* --- 3. PRODUCTION TABLE --- */}
        <div className="mb-10">
          <div className="mb-6 flex flex-col gap-4 px-2 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h3 className="flex items-center text-xl font-black uppercase text-slate-800">
                <ListTree size={24} className="mr-2 shrink-0 text-indigo-600" />
                รายละเอียดผลการขึ้นรูปรายม้วน
              </h3>
              <p className="mt-1 text-xs font-bold italic tracking-tight text-slate-400">
                แยกแสดงผลจัดกลุ่มตาม ล็อตการผลิต, รหัสวัตถุดิบ และ วันที่ผลิตวัตถุดิบ
              </p>
            </div>
            <div className="flex items-center space-x-3 shrink-0">
              <button
                onClick={() => setShowMaterialModal(true)}
                className={`${btn.base} ${btn.secondary} ${btn.md}`}
              >
                <ClipboardList size={18} /> <span>รายการเบิก</span>
              </button>
              {canCreate && !isReadOnly && (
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
                  <th className={dt.thCenter}>วันที่ผลิตวัตถุดิบ</th>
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
                    const groupTotal = groupQtyA + groupQtyB;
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
                                  <span>Lot : {records[0].lotNo ?? "N/A"}</span>
                                </div>
                                {records[0].materialCode && (
                                  <div className="rounded-lg bg-emerald-600 px-3 py-1 text-[10px] font-black uppercase text-white shadow-sm">
                                    รหัสวัตถุดิบ : {records[0].materialCode}
                                  </div>
                                )}
                                {records[0].materialProductionDate && (
                                  <div className="rounded-lg bg-amber-600 px-3 py-1 text-[10px] font-black uppercase text-white shadow-sm">
                                    วันที่ผลิตวัตถุดิบ : {new Date(records[0].materialProductionDate).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}
                                  </div>
                                )}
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
                                      {canEdit && !isReadOnly && (
                                        <button
                                          onClick={() => setEditingRoll(rec)}
                                          className={`${btn.base} ${btn.icon} ${btn.iconPrimary}`}
                                        >
                                          <Edit2 size={14} />
                                        </button>
                                      )}
                                      {canDelete && !isReadOnly && (
                                        <button
                                          onClick={() => handleDeleteClick(rec)}
                                          className={`${btn.base} ${btn.icon} rounded-lg border border-red-200 bg-red-50 p-2 text-red-600 shadow-sm transition-all hover:bg-red-600 hover:text-white dark:border-red-800 dark:bg-red-900/30 dark:text-red-400`}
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
                                    <div className="text-[10px] font-bold uppercase italic text-slate-400">
                                      จน.ม้วน : {rec.rollQty != null ? rec.rollQty.toFixed(2) : "-"}
                                    </div>
                                  </td>
                                  <td className="bg-blue-50/20 px-6 py-4 text-center font-bold text-blue-700">
                                    {rec.weight != null ? rec.weight.toFixed(2) : "-"}
                                  </td>
                                  <td className="px-6 py-4 text-center font-medium text-slate-500">
                                    {rec.thicknessBeforeVac ?? "-"} / {rec.thicknessAfterVac ?? "-"}
                                  </td>
                                  <td className="px-6 py-4 text-center font-bold italic text-slate-400">
                                    {rec.materialProductionDate
                                      ? new Date(rec.materialProductionDate).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })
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
                                    {(rec.qtyA ?? 0) + (rec.qtyB ?? 0)}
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
                                {groupWeight.toFixed(2)}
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
                      {totals.weight.toFixed(2)}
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
          isReadOnly={isReadOnly}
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
          jobMaterialCode={detail?.materialCode || ""}
          jobOrderId={detail?.jobOrderId || id}
          jobNo={detail?.jobNo || ""}
          rollNumber={(detail?.records.length ?? 0) + 1}
          onClose={() => setShowAddModal(false)}
          onSaved={loadDetail}
          existingRecords={detail?.records || []}
        />
      )}
      {editingRoll && (
        <AddRollModal
          productionOrderId={detail?.id || ""}
          productCode={detail?.productCode || ""}
          jobMaterialCode={detail?.materialCode || ""}
          jobOrderId={detail?.jobOrderId || id}
          jobNo={detail?.jobNo || ""}
          rollNumber={editingRoll.seq ?? 0}
          recordId={editingRoll.id}
          initialData={editingRoll}
          onClose={() => setEditingRoll(null)}
          onSaved={loadDetail}
          existingRecords={detail?.records || []}
        />
      )}

      {/* --- DELETE CONFIRM MODAL --- */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => !deleteLoading && setShowDeleteConfirm(false)}
        showCloseButton={false}
        className="max-w-sm"
        disableClickOutside={true}
      >
        <div className="p-6 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-900/20 dark:text-red-400">
            <Trash2 size={32} />
          </div>
          <h3 className="mb-2 text-lg font-bold text-slate-800 dark:text-white">
            ยืนยันการลบข้อมูลม้วน?
          </h3>
          <p className="mb-2 text-sm text-slate-500 dark:text-gray-400">
            คุณต้องการลบข้อมูลม้วน Seq <span className="font-bold text-red-600">{deleteTarget?.seq ?? ""}</span>
            <br />
            (Lot: {deleteTarget?.lotNo ?? "N/A"}) หรือไม่?
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              onClick={() => setShowDeleteConfirm(false)}
              disabled={deleteLoading}
              className={`${btn.base} ${btn.md} ${btn.secondary} w-full`}
            >
              ยกเลิก
            </button>
            <button
              onClick={handleDeleteConfirm}
              disabled={deleteLoading}
              className={`${btn.base} ${btn.md} ${btn.danger} w-full`}
            >
              ยืนยัน
            </button>
          </div>
        </div>
      </Modal>

      {/* --- DELETE WHOLE PRODUCTION ORDER (HEADER) CONFIRM --- */}
      <Modal
        isOpen={showDeleteOrder}
        onClose={() => !deleteOrderLoading && setShowDeleteOrder(false)}
        showCloseButton={false}
        className="max-w-md"
        disableClickOutside={true}
      >
        <div className="p-6">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-900/20 dark:text-red-400">
            <Trash2 size={32} />
          </div>
          <h3 className="mb-2 text-center text-lg font-bold text-slate-800 dark:text-white">
            ยืนยันการลบรายการขึ้นรูป?
          </h3>
          <p className="mb-4 text-center text-sm text-slate-500 dark:text-gray-400">
            จะลบรายการขึ้นรูปของ Job{" "}
            <span className="font-bold text-red-600">{detail?.jobNo}</span>
            {deleteOrderInfo ? (
              <>
                {" "}พร้อมม้วนทั้งหมด{" "}
                <span className="font-bold">{deleteOrderInfo.rollCount}</span> ม้วน
              </>
            ) : null}{" "}
            อย่างถาวร
          </p>

          {deleteOrderInfo?.hasDownstream && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-400">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <span>
                งานนี้มีข้อมูลขั้นถัดไปแล้ว (ตัด / แกะ / เข้าคลัง) การลบอาจกระทบข้อมูลที่เกี่ยวข้อง
              </span>
            </div>
          )}

          <label className="mb-1 block text-xs font-bold text-gray-600 dark:text-gray-400">
            พิมพ์ Job No.{" "}
            <span className="font-mono text-red-600">{detail?.jobNo}</span>{" "}
            เพื่อยืนยัน
          </label>
          <input
            value={confirmOrderJobNo}
            onChange={(e) => setConfirmOrderJobNo(e.target.value)}
            placeholder="ระบุ Job No."
            className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              onClick={() => setShowDeleteOrder(false)}
              disabled={deleteOrderLoading}
              className={`${btn.base} ${btn.md} ${btn.secondary} w-full`}
            >
              ยกเลิก
            </button>
            <button
              onClick={handleDeleteOrderConfirm}
              disabled={deleteOrderLoading || confirmOrderJobNo.trim() !== detail?.jobNo}
              className={`${btn.base} ${btn.md} ${btn.danger} w-full`}
            >
              {deleteOrderLoading ? "กำลังลบ..." : "ลบถาวร"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// --- Sub-components ---

interface InfoCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onEdit?: () => void;
  className?: string;
}

const InfoCard: React.FC<InfoCardProps> = ({
  title,
  icon,
  children,
  onEdit,
  className = "",
}) => (
  <div className={`relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-gray-700 dark:bg-gray-800 ${className}`}>
    <div>
      <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          {icon}
          <h4 className="text-xs font-bold tracking-widest text-slate-500 uppercase dark:text-gray-400">
            {title}
          </h4>
        </div>

        {onEdit && (
          <button
            onClick={onEdit}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-all hover:bg-blue-50 hover:text-blue-600 active:scale-90"
          >
            <Edit3 size={14} />
          </button>
        )}
      </div>
      <div className="space-y-1">{children}</div>
    </div>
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
  color = "text-slate-700 dark:text-gray-200",
}) => (
  <div className="group flex items-start justify-between gap-4 border-b border-dashed border-slate-100 py-1.5 last:border-0 dark:border-gray-700/50">
    <span className="whitespace-nowrap pt-0.5 text-[11px] font-medium tracking-tight text-slate-500 sm:text-xs dark:text-gray-400">
      {label}
    </span>
    <span
      className={`break-words text-right text-sm ${isStrong ? "font-bold" : "font-medium"} ${color}`}
    >
      {value || "-"}
    </span>
  </div>
);


