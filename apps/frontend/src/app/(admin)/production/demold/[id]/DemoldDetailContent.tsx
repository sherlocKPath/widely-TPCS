"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { demoldService } from "@/services/demoldService";
import type {
  DemoldDetailDto,
  DemoldItemDetailDto,
  SaveDemoldRequest,
} from "@/types/demold";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import AddJobModal from "./components/AddJobModal";
import AddStaffModal from "./components/AddStaffModal";
import DemoldExceedModal from "./components/DemoldExceedModal";
import type { ExceededDemoldJob } from "./components/DemoldExceedModal";
import { usePermission } from "@/hooks/usePermission";
import { sanitizePositiveInteger, blockNonDigitKeys } from "@/lib/validationForm";

// ── Local state types ──
interface LocalStaff {
  staffId: string;
  staffName: string;
  performances: Record<string, { qtyA: number; qtyB: number }>;
}

interface DemoldDetailContentProps {
  id: string;
}

export default function DemoldDetailContent({ id }: DemoldDetailContentProps) {
  const router = useRouter();
  const { canCreate, canEdit, canDelete } = usePermission("/production/demold");

  // API data
  const [detail, setDetail] = useState<DemoldDetailDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Local state for editing
  const [localItems, setLocalItems] = useState<DemoldItemDetailDto[]>([]);
  const [localStaffs, setLocalStaffs] = useState<LocalStaff[]>([]);
  const [finishedItems, setFinishedItems] = useState<Record<string, boolean>>({});
  const [remark, setRemark] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  // Modals
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);

  // Confirm dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ isOpen: false, title: "", message: "", onConfirm: () => {} });

  // Saving
  const [isSaving, setIsSaving] = useState(false);

  // Exceed modal
  const [exceedModal, setExceedModal] = useState<{
    isOpen: boolean;
    exceededJobs: ExceededDemoldJob[];
  }>({ isOpen: false, exceededJobs: [] });

  // Delete whole demold session
  const [showDelete, setShowDelete] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── Load detail ──
  useEffect(() => {
    const loadDetail = async () => {
      try {
        setIsLoading(true);
        const res = await demoldService.getDetail(id);
        if (res.data.success && res.data.data) {
          const d = res.data.data;
          setDetail(d);
          setLocalItems(d.items);
          setStartTime(d.startTime ?? "");
          setEndTime(d.endTime ?? "");
          setRemark(d.remark ?? "");

          // Build local staffs from API data
          const staffs: LocalStaff[] = d.staffs.map((s) => {
            const perfs: Record<string, { qtyA: number; qtyB: number }> = {};
            s.performances.forEach((p) => {
              perfs[p.demoldItemId] = {
                qtyA: p.qtyA ?? 0,
                qtyB: p.qtyB ?? 0,
              };
            });
            return { staffId: s.staffId, staffName: s.staffName, performances: perfs };
          });
          setLocalStaffs(staffs);
        }
      } catch {
        // If API fails (e.g. test ID), keep empty state
      } finally {
        setIsLoading(false);
      }
    };
    loadDetail();
  }, [id]);

  // ── Handlers ──
  const handlePerfChange = useCallback(
    (staffIdx: number, itemId: string, field: "qtyA" | "qtyB", value: string) => {
      const num = sanitizePositiveInteger(value);
      setLocalStaffs((prev) => {
        const next = [...prev];
        const staff = { ...next[staffIdx] };
        staff.performances = { ...staff.performances };
        staff.performances[itemId] = {
          ...staff.performances[itemId],
          [field]: num,
        };
        next[staffIdx] = staff;
        return next;
      });
    },
    []
  );

  const handleAddJob = useCallback(
    (job: {
      jobOrderId: string;
      jobNo: string;
      productCode: string;
      productShortName: string | null;
      packSizeId: string;
      packSizeAmount: number;
    }) => {
      // Guard: ห้ามเพิ่ม Job + Pack Size ที่ซ้ำกับรายการเดิม
      const isDuplicate = localItems.some(
        (i) => i.jobOrderId === job.jobOrderId && i.packSizeId === job.packSizeId
      );
      if (isDuplicate) {
        toast.error(`Job ${job.jobNo} กับ Pack ${job.packSizeAmount} ชิ้น ถูกเพิ่มไว้แล้ว`);
        return;
      }

      const tempId = `new-${Date.now()}`;
      const newItem: DemoldItemDetailDto = {
        id: tempId,
        jobOrderId: job.jobOrderId,
        jobNo: job.jobNo,
        productCode: job.productCode,
        productShortName: job.productShortName,
        packSizeId: job.packSizeId,
        packSizeAmount: job.packSizeAmount,
      };
      setLocalItems((prev) => [...prev, newItem]);

      // Add empty performance for every existing staff
      setLocalStaffs((prev) =>
        prev.map((s) => ({
          ...s,
          performances: {
            ...s.performances,
            [tempId]: { qtyA: 0, qtyB: 0 },
          },
        }))
      );
    },
    [localItems]
  );

  const handleAddStaff = useCallback(
    (staff: { staffId: string; staffName: string }) => {
      const perfs: Record<string, { qtyA: number; qtyB: number }> = {};
      localItems.forEach((item) => {
        perfs[item.id] = { qtyA: 0, qtyB: 0 };
      });
      setLocalStaffs((prev) => [
        ...prev,
        { staffId: staff.staffId, staffName: staff.staffName, performances: perfs },
      ]);
    },
    [localItems]
  );

  const doRemoveJob = useCallback((itemId: string) => {
    setLocalItems((prev) => prev.filter((i) => i.id !== itemId));
    setLocalStaffs((prev) =>
      prev.map((s) => {
        const perfs = { ...s.performances };
        delete perfs[itemId];
        return { ...s, performances: perfs };
      })
    );
    setFinishedItems((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  }, []);

  const handleRemoveJob = useCallback(
    (itemId: string, jobNo: string | null) => {
      setConfirmDialog({
        isOpen: true,
        title: "ลบ Job ออกจากรายการ",
        message: `ต้องการลบ Job "${jobNo ?? "-"}" และข้อมูลผลงานทั้งหมดที่เกี่ยวข้องหรือไม่?`,
        onConfirm: () => doRemoveJob(itemId),
      });
    },
    [doRemoveJob]
  );

  const doRemoveStaff = useCallback((staffIdx: number) => {
    setLocalStaffs((prev) => prev.filter((_, i) => i !== staffIdx));
  }, []);

  const handleRemoveStaff = useCallback(
    (staffIdx: number, staffName: string) => {
      setConfirmDialog({
        isOpen: true,
        title: "ลบผู้แกะออกจากรายการ",
        message: `ต้องการลบ "${staffName}" และข้อมูลผลงานทั้งหมดที่เกี่ยวข้องหรือไม่?`,
        onConfirm: () => doRemoveStaff(staffIdx),
      });
    },
    [doRemoveStaff]
  );

  const toggleFinished = useCallback((itemId: string) => {
    setFinishedItems((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  }, []);

  // ── Computed values ──
  const columnTotals = useMemo(() => {
    const totals: Record<string, { qtyA: number; qtyB: number }> = {};
    localItems.forEach((item) => {
      let sumA = 0;
      let sumB = 0;
      localStaffs.forEach((staff) => {
        const p = staff.performances[item.id];
        if (p) {
          sumA += p.qtyA;
          sumB += p.qtyB;
        }
      });
      totals[item.id] = { qtyA: sumA, qtyB: sumB };
    });
    return totals;
  }, [localItems, localStaffs]);

  const staffRowTotals = useMemo(() => {
    return localStaffs.map((staff) => {
      let total = 0;
      Object.values(staff.performances).forEach((p) => {
        total += p.qtyA + p.qtyB;
      });
      return total;
    });
  }, [localStaffs]);

  const grandTotalPacks = useMemo(() => {
    return staffRowTotals.reduce((sum, v) => sum + v, 0);
  }, [staffRowTotals]);

  const grandTotalPieces = useMemo(() => {
    let total = 0;
    localItems.forEach((item) => {
      const ct = columnTotals[item.id];
      if (ct) {
        total += (ct.qtyA + ct.qtyB) * item.packSizeAmount;
      }
    });
    return total;
  }, [localItems, columnTotals]);

  // ── Save ──
  const handleSave = async () => {
    try {
      setIsSaving(true);

      // --- Validate: ค่าบันทึกรวม (ทุกวัน) ต้องไม่เกิน Limit (VAC) ---
      const uniqueJobOrderIds = [...new Set(localItems.map((item) => item.jobOrderId))];
      if (uniqueJobOrderIds.length > 0) {
        // ส่ง excludeDemoldId = id ของ demold session ปัจจุบัน เพื่อไม่นับซ้ำ
        const valRes = await demoldService.getValidationLimits(uniqueJobOrderIds, id);
        if (valRes.data.success && valRes.data.data) {
          const limitMap = new Map(
            valRes.data.data.map((v) => [v.jobOrderId, v])
          );

          // Aggregate current demold totals per jobOrderId (in pieces = packs × packSizeAmount)
          const demoldByJob: Record<string, { currentPieces: number; jobNo: string }> = {};
          localItems.forEach((item) => {
            const ct = columnTotals[item.id];
            const packs = (ct?.qtyA ?? 0) + (ct?.qtyB ?? 0);
            const pieces = packs * item.packSizeAmount;
            if (!demoldByJob[item.jobOrderId]) {
              demoldByJob[item.jobOrderId] = { currentPieces: 0, jobNo: item.jobNo ?? "-" };
            }
            demoldByJob[item.jobOrderId].currentPieces += pieces;
          });

          // Compare: existing (other days) + current (this session) vs limit
          const exceeded: ExceededDemoldJob[] = [];
          for (const [jobOrderId, demold] of Object.entries(demoldByJob)) {
            const validation = limitMap.get(jobOrderId);
            const limit = validation?.limit ?? 0;
            const existingByDate = validation?.existingDemoldByDate ?? [];
            const existingPieces = validation?.existingDemoldPieces ?? 0;
            const grandTotal = existingPieces + demold.currentPieces;
            if (grandTotal > limit) {
              // Build per-date breakdown so user understands where the grand total came from.
              // Backend already excludes the current session, so append it here.
              const breakdown = existingByDate.map((d) => ({
                date: d.date,
                pieces: d.pieces,
                isCurrent: false,
              }));
              if (demold.currentPieces > 0 && detail?.demoldDate) {
                breakdown.push({
                  date: detail.demoldDate,
                  pieces: demold.currentPieces,
                  isCurrent: true,
                });
              }
              breakdown.sort((a, b) => a.date.localeCompare(b.date));

              exceeded.push({
                jobNo: demold.jobNo,
                demoldTotal: grandTotal,
                limit,
                overAmount: grandTotal - limit,
                hasCutting: validation?.hasCutting ?? false,
                breakdown,
              });
            }
          }

          if (exceeded.length > 0) {
            setExceedModal({ isOpen: true, exceededJobs: exceeded });
            setIsSaving(false);
            return;
          }
        }
      }

      // --- Save ---
      const payload: SaveDemoldRequest = {
        startTime,
        endTime,
        remark: remark || undefined,
        items: localItems.map((item) => ({
          id: item.id.startsWith("new-") ? undefined : item.id,
          jobOrderId: item.jobOrderId,
          jobNo: item.jobNo ?? undefined,
          productCode: item.productCode,
          packSizeId: item.packSizeId,
          packSizeAmount: item.packSizeAmount,
        })),
        staffs: localStaffs.map((staff) => ({
          staffId: staff.staffId,
          performances: localItems.map((item, itemIndex) => {
            const p = staff.performances[item.id] ?? { qtyA: 0, qtyB: 0 };
            return {
              itemIndex,
              qtyA: p.qtyA || undefined,
              qtyB: p.qtyB || undefined,
            };
          }),
        })),
      };
      await demoldService.save(id, payload);
      toast.success("บันทึกข้อมูลสำเร็จ");
    } catch {
      toast.error("เกิดข้อผิดพลาดในการบันทึก");
    } finally {
      setIsSaving(false);
    }
  };

  // ── Delete whole demold session ──
  const handleDeleteConfirm = async () => {
    try {
      setDeleteLoading(true);
      const res = await demoldService.deleteDemold(id);
      if (res.data.success) {
        toast.success("ลบบันทึกการแกะเรียบร้อยแล้ว");
        router.push("/production/demold");
      } else {
        toast.error(res.data.message || "เกิดข้อผิดพลาด");
        setDeleteLoading(false);
      }
    } catch (err) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr?.response?.data?.message || "ระบบขัดข้อง ไม่สามารถลบได้");
      setDeleteLoading(false);
    }
  };

  // ── Format date ──
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const yyyy = d.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    } catch {
      return dateStr;
    }
  };

  // ── Render ──
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-16">
        <div className="text-center">
          <div className="border-brand-500 mx-auto h-8 w-8 animate-spin rounded-full border-4 border-t-transparent" />
          <p className="mt-3 text-sm text-gray-500">กำลังโหลดข้อมูล...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 p-4 md:p-6">
      {/* ── Header ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white/90">
            สรุปการแกะสินค้าประจำวันที่ : {formatDate(detail?.demoldDate)}
          </h2>
          <p className="mt-1 text-sm font-bold text-blue-600 dark:text-blue-400">
            กะผลิต : {detail?.shiftName ?? "-"} เวลา {startTime || "-"} - {endTime || "-"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canDelete && (
            <button
              onClick={() => setShowDelete(true)}
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-600 shadow-sm transition hover:bg-red-100 active:scale-95 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.16-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.04-2.09 1.02-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
              </svg>
              ลบบันทึกการแกะ
            </button>
          )}
          {canDelete && (
            <div aria-hidden className="mx-1 h-8 w-px bg-gray-200 dark:bg-gray-700" />
          )}
          <button
            onClick={() => {
              if (window.history.length > 1) {
                router.back();
              } else {
                router.push("/production/demold");
              }
            }}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-600 shadow-sm transition hover:bg-gray-50 active:scale-95 dark:border-gray-700 dark:bg-white/[0.05] dark:text-gray-300"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            กลับ
          </button>
          {canEdit && (
            <button
              onClick={handleSave}
              disabled={isSaving || localItems.length === 0}
              className="bg-brand-500 hover:bg-brand-600 flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-md transition active:scale-95 disabled:opacity-50"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              {isSaving ? "กำลังบันทึก..." : "บันทึกข้อมูลทั้งหมด"}
            </button>
          )}
        </div>
      </div>

      {/* ── Pivot Table ── */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            {/* ── THEAD ── */}
            <thead>
              {/* Row 1: Job headers */}
              <tr className="border-b border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-white/[0.04]">
                <th
                  rowSpan={2}
                  className="sticky left-0 z-10 min-w-[140px] border-r border-gray-200 bg-gray-50 px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                >
                  ผู้แกะ
                </th>
                {localItems.map((item) => {
                  const isItemLocked = item.jobStatusCode === "COMPLETED";
                  return (
                    <th
                      key={item.id}
                      colSpan={2}
                      className={`border-r border-gray-200 px-3 py-2 text-center dark:border-gray-700 ${isItemLocked ? "bg-amber-50/40 dark:bg-amber-900/10" : ""}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex-1 text-left">
                          <div className="text-xs font-bold text-blue-700 dark:text-blue-400">
                            {item.jobNo ?? "-"}
                          </div>
                          <div className="text-[10px] text-gray-500 dark:text-gray-400">
                            {item.productShortName ?? item.productCode}
                          </div>
                          <div className="text-[10px] text-gray-400 dark:text-gray-500">
                            Pack: {item.packSizeAmount} ชิ้น
                          </div>
                          {isItemLocked && (
                            <div className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                              ปิดงานแล้ว
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-1">
                          {!isItemLocked && (
                            <button
                              type="button"
                              onClick={() => toggleFinished(item.id)}
                              title={finishedItems[item.id] ? "แกะหมดแล้ว" : "คลิกเพื่อระบุว่าแกะหมด"}
                              className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                                finishedItems[item.id]
                                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                  : "bg-gray-100 text-gray-500 hover:bg-amber-100 hover:text-amber-700 dark:bg-gray-800 dark:text-gray-400"
                              }`}
                            >
                              {finishedItems[item.id] ? "✓ หมด" : "แกะหมด"}
                            </button>
                          )}
                          {canDelete && !isItemLocked && (
                            <button
                              type="button"
                              onClick={() => handleRemoveJob(item.id, item.jobNo)}
                              className="rounded-lg px-2 py-1 text-[10px] font-bold text-red-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                            >
                              ✕ ลบ
                            </button>
                          )}
                        </div>
                      </div>
                    </th>
                  );
                })}
                {/* Add job button column */}
                <th
                  rowSpan={2}
                  className="border-r border-gray-200 bg-gray-50 px-2 py-3 text-center dark:border-gray-700 dark:bg-gray-900"
                >
                  {canCreate && (
                    <button
                      type="button"
                      onClick={() => setIsJobModalOpen(true)}
                      className="bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-900/20 dark:text-brand-400 rounded-lg px-3 py-2 text-xs font-bold transition active:scale-95"
                    >
                      + เพิ่ม Job
                    </button>
                  )}
                </th>
                {/* Total column */}
                <th
                  rowSpan={2}
                  className="min-w-[100px] bg-gray-50 px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-gray-600 dark:bg-gray-900 dark:text-gray-300"
                >
                  รวมผลงาน
                  <br />
                  แต่ละคน
                </th>
              </tr>
              {/* Row 2: A/B sub-headers */}
              <tr className="border-b border-gray-300 bg-gray-100/50 dark:border-gray-600 dark:bg-white/[0.06]">
                {localItems.map((item) => (
                  <React.Fragment key={item.id}>
                    <th className="min-w-[70px] border-r border-gray-200 px-2 py-2 text-center text-xs font-bold text-gray-500 dark:border-gray-700 dark:text-gray-400">
                      A
                    </th>
                    <th className="min-w-[70px] border-r border-gray-200 px-2 py-2 text-center text-xs font-bold text-gray-500 dark:border-gray-700 dark:text-gray-400">
                      B
                    </th>
                  </React.Fragment>
                ))}
              </tr>
            </thead>

            {/* ── TBODY ── */}
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {localStaffs.length === 0 && localItems.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-16 text-center">
                    <div className="mx-auto max-w-xs">
                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                        <svg className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
                        </svg>
                      </div>
                      <p className="text-sm font-bold text-gray-600 dark:text-gray-300">ยังไม่มีข้อมูล</p>
                      <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
                        กดปุ่ม &quot;เพิ่ม Job&quot; และ &quot;เพิ่มพนักงาน&quot; เพื่อเริ่มบันทึกผลงาน
                      </p>
                    </div>
                  </td>
                </tr>
              )}

              {localStaffs.map((staff, staffIdx) => (
                <tr
                  key={staff.staffId}
                  className="transition hover:bg-gray-50/50 dark:hover:bg-white/[0.02]"
                >
                  {/* Staff name cell */}
                  <td className="sticky left-0 z-10 border-r border-gray-200 bg-white px-4 py-2.5 dark:border-gray-700 dark:bg-gray-900">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-gray-700 dark:text-gray-200">
                        {staff.staffName}
                      </span>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStaff(staffIdx, staff.staffName)}
                          className="shrink-0 rounded-md p-1 text-gray-300 transition hover:bg-red-50 hover:text-red-500 dark:text-gray-600 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                          title="ลบพนักงาน"
                        >
                          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </td>

                  {/* Performance inputs */}
                  {localItems.map((item) => {
                    const perf = staff.performances[item.id] ?? { qtyA: 0, qtyB: 0 };
                    const isFinished = finishedItems[item.id];
                    const isItemLocked = item.jobStatusCode === "COMPLETED";
                    const isDisabled = isFinished || isItemLocked;
                    const lockBg = isItemLocked ? "bg-amber-50/30 dark:bg-amber-900/5" : "";
                    return (
                      <React.Fragment key={item.id}>
                        <td className={`border-r border-gray-100 px-1 py-1.5 dark:border-gray-800 ${lockBg}`}>
                          <input
                            type="number"
                            min={0}
                            value={perf.qtyA || ""}
                            onChange={(e) => handlePerfChange(staffIdx, item.id, "qtyA", e.target.value)}
                            onKeyDown={(e) => blockNonDigitKeys(e.nativeEvent)}
                            disabled={isDisabled}
                            title={isItemLocked ? "Job ปิดงานแล้ว แก้ไขไม่ได้" : undefined}
                            className="w-full rounded-lg border border-gray-200 bg-white px-2 py-2 text-center text-sm font-semibold text-gray-800 outline-none transition focus:border-brand-400 focus:ring-1 focus:ring-brand-400 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:disabled:bg-gray-800 dark:disabled:text-gray-500"
                          />
                        </td>
                        <td className={`border-r border-gray-200 px-1 py-1.5 dark:border-gray-700 ${lockBg}`}>
                          <input
                            type="number"
                            min={0}
                            value={perf.qtyB || ""}
                            onChange={(e) => handlePerfChange(staffIdx, item.id, "qtyB", e.target.value)}
                            onKeyDown={(e) => blockNonDigitKeys(e.nativeEvent)}
                            disabled={isDisabled}
                            title={isItemLocked ? "Job ปิดงานแล้ว แก้ไขไม่ได้" : undefined}
                            className="w-full rounded-lg border border-gray-200 bg-white px-2 py-2 text-center text-sm font-semibold text-gray-800 outline-none transition focus:border-brand-400 focus:ring-1 focus:ring-brand-400 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:disabled:bg-gray-800 dark:disabled:text-gray-500"
                          />
                        </td>
                      </React.Fragment>
                    );
                  })}

                  {/* Add job spacer */}
                  <td className="border-r border-gray-200 dark:border-gray-700" />

                  {/* Row total */}
                  <td className="px-4 py-2.5 text-center">
                    <span className="text-sm font-bold text-brand-600 dark:text-brand-400">
                      {staffRowTotals[staffIdx] || 0}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>

            {/* ── TFOOT ── */}
            {localItems.length > 0 && (
              <tfoot>
                {/* รวมห่อ */}
                <tr className="border-t-2 border-gray-300 bg-gray-50 dark:border-gray-600 dark:bg-white/[0.04]">
                  <td className="sticky left-0 z-10 border-r border-gray-200 bg-gray-50 px-4 py-3 text-xs font-bold uppercase tracking-wider text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
                    รวมห่อ
                  </td>
                  {localItems.map((item) => {
                    const ct = columnTotals[item.id] ?? { qtyA: 0, qtyB: 0 };
                    return (
                      <React.Fragment key={item.id}>
                        <td className="border-r border-gray-200 px-2 py-3 text-center text-sm font-bold text-gray-700 dark:border-gray-700 dark:text-gray-200">
                          {ct.qtyA}
                        </td>
                        <td className="border-r border-gray-200 px-2 py-3 text-center text-sm font-bold text-gray-700 dark:border-gray-700 dark:text-gray-200">
                          {ct.qtyB}
                        </td>
                      </React.Fragment>
                    );
                  })}
                  <td className="border-r border-gray-200 dark:border-gray-700" />
                  <td className="px-4 py-3 text-center text-sm font-bold text-brand-600 dark:text-brand-400">
                    {grandTotalPacks}
                  </td>
                </tr>

                {/* รวมชิ้น */}
                <tr className="border-t border-gray-200 bg-gray-100/50 dark:border-gray-700 dark:bg-white/[0.06]">
                  <td className="sticky left-0 z-10 border-r border-gray-200 bg-gray-100/50 px-4 py-3 text-xs font-bold uppercase tracking-wider text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
                    รวมชิ้น
                  </td>
                  {localItems.map((item) => {
                    const ct = columnTotals[item.id] ?? { qtyA: 0, qtyB: 0 };
                    return (
                      <React.Fragment key={item.id}>
                        <td className="border-r border-gray-200 px-2 py-3 text-center text-sm font-bold text-emerald-600 dark:border-gray-700 dark:text-emerald-400">
                          {(ct.qtyA * item.packSizeAmount).toLocaleString()}
                        </td>
                        <td className="border-r border-gray-200 px-2 py-3 text-center text-sm font-bold text-emerald-600 dark:border-gray-700 dark:text-emerald-400">
                          {(ct.qtyB * item.packSizeAmount).toLocaleString()}
                        </td>
                      </React.Fragment>
                    );
                  })}
                  <td className="border-r border-gray-200 dark:border-gray-700" />
                  <td className="px-4 py-3 text-center text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {grandTotalPieces.toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Add staff button — below table */}
        <div className="border-t border-gray-200 bg-gray-50/50 px-4 py-3 dark:border-gray-800 dark:bg-white/[0.02]">
          {canCreate && (
            <button
              type="button"
              onClick={() => setIsStaffModalOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-600 transition hover:bg-emerald-100 active:scale-95 dark:bg-emerald-900/20 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM3 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 9.374 21c-2.331 0-4.512-.645-6.374-1.766Z" />
              </svg>
              เพิ่มรายชื่อพนักงานผู้แกะสินค้า
            </button>
          )}
        </div>
      </div>

      {/* ── Remark ── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-white/[0.03]">
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          หมายเหตุ
        </label>
        <input
          type="text"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          placeholder="หมายเหตุ (ถ้ามี)"
          className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 outline-none transition focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />
      </div>

      {/* ── Modals ── */}
      <AddJobModal
        isOpen={isJobModalOpen}
        onClose={() => setIsJobModalOpen(false)}
        onConfirm={handleAddJob}
      />
      <AddStaffModal
        isOpen={isStaffModalOpen}
        onClose={() => setIsStaffModalOpen(false)}
        onConfirm={handleAddStaff}
        existingStaffIds={localStaffs.map((s) => s.staffId)}
      />
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDialog.onConfirm}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmLabel="ลบ"
        variant="danger"
      />

      <DemoldExceedModal
        isOpen={exceedModal.isOpen}
        onClose={() => setExceedModal({ isOpen: false, exceededJobs: [] })}
        exceededJobs={exceedModal.exceededJobs}
      />

      {/* ── Delete demold session ── */}
      <Modal
        isOpen={showDelete}
        onClose={() => !deleteLoading && setShowDelete(false)}
        showCloseButton={false}
        className="max-w-sm"
        disableClickOutside={true}
      >
        {localItems.length > 0 ? (
          <div className="p-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-500 dark:bg-amber-900/20 dark:text-amber-400">
              <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
              </svg>
            </div>
            <h3 className="mb-2 text-lg font-bold text-gray-800 dark:text-white/90">
              ไม่สามารถลบบันทึกการแกะได้
            </h3>
            <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
              กรุณาลบรายการ (Job) ทั้งหมดออกจากบันทึกการแกะนี้ก่อน จึงจะลบบันทึกได้
            </p>
            <button
              type="button"
              onClick={() => setShowDelete(false)}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-600 transition hover:bg-gray-50 active:scale-95 dark:border-gray-700 dark:bg-white/[0.05] dark:text-gray-300"
            >
              เข้าใจแล้ว
            </button>
          </div>
        ) : (
          <div className="p-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-900/20 dark:text-red-400">
              <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.16-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.04-2.09 1.02-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
              </svg>
            </div>
            <h3 className="mb-2 text-lg font-bold text-gray-800 dark:text-white/90">
              ยืนยันการลบบันทึกการแกะ?
            </h3>
            <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
              ต้องการลบบันทึกการแกะประจำวันที่{" "}
              <span className="font-bold text-red-600">{formatDate(detail?.demoldDate)}</span>{" "}
              อย่างถาวรหรือไม่?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowDelete(false)}
                disabled={deleteLoading}
                className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-600 transition hover:bg-gray-50 active:scale-95 disabled:opacity-50 dark:border-gray-700 dark:bg-white/[0.05] dark:text-gray-300"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleteLoading}
                className="flex-1 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-red-600 active:scale-95 disabled:opacity-50"
              >
                {deleteLoading ? "กำลังลบ..." : "ลบถาวร"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
