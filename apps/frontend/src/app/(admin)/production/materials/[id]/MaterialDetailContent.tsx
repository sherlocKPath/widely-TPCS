"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Edit2,
  Plus,
  Trash2,
  Settings,
  Layers,
  ClipboardList,
  X,
  Save,
  Edit3,
  Package,
  Hash,
  Calendar,
  FileText,
  ChevronDown,
} from "lucide-react";
import { materialService } from "@/services/materialService";
import type {
  MaterialRequisitionDetailDto,
  MaterialRequisitionItemDto,
  MaterialRequisitionSaveRequest,
} from "@/types/production";

interface MaterialDetailContentProps {
  id: string;
}

// --- Local item type (for items not yet saved to DB) ---
interface LocalItemFormData {
  materialCode: string;
  lotNo: string;
  productionDate: string;
  amount: string | number;
  remark: string;
}

const emptyForm: LocalItemFormData = {
  materialCode: "",
  lotNo: "",
  productionDate: "",
  amount: "",
  remark: "",
};

export default function MaterialDetailContent({ id }: MaterialDetailContentProps) {
  const router = useRouter();
  const [detail, setDetail] = useState<MaterialRequisitionDetailDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- Local items state ---
  const [localItems, setLocalItems] = useState<MaterialRequisitionItemDto[]>([]);

  // --- Modal state ---
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [deletingIndex, setDeletingIndex] = useState<number | null>(null);
  const [formData, setFormData] = useState<LocalItemFormData>(emptyForm);
  const [formErrors, setFormErrors] = useState<string | null>(null);

  const isCreate = !detail || detail.items.length === 0;

  const loadDetail = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await materialService.getById(id);
      if (res.data.success && res.data.data) {
        setDetail(res.data.data);
        setLocalItems(res.data.data.items ?? []);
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
    router.push("/production/materials");
  };

  // --- ADD ---
  const handleAddClick = () => {
    setEditingIndex(null);
    setFormData(emptyForm);
    setFormErrors(null);
    setShowFormModal(true);
  };

  // --- EDIT ---
  const handleEditClick = (index: number) => {
    const item = localItems[index];
    setEditingIndex(index);
    setFormData({
      materialCode: item.materialCode ?? "",
      lotNo: item.lotNo ?? "",
      productionDate: item.productionDate ?? "",
      amount: item.amount ?? "",
      remark: item.remark ?? "",
    });
    setFormErrors(null);
    setShowFormModal(true);
  };

  // --- SAVE FORM (add or edit) ---
  const handleFormSave = () => {
    // Validate required fields
    if (!formData.materialCode || !formData.lotNo || !formData.amount) {
      setFormErrors("กรุณากรอก รหัสวัตถุดิบ, Lot No. และ จำนวน ให้ครบถ้วน");
      return;
    }

    const amount = Number(formData.amount);
    if (isNaN(amount) || amount <= 0) {
      setFormErrors("จำนวนต้องมากกว่า 0");
      return;
    }

    if (editingIndex !== null) {
      // --- Update existing item ---
      setLocalItems((prev) =>
        prev.map((item, i) =>
          i === editingIndex
            ? {
                ...item,
                materialCode: formData.materialCode,
                lotNo: formData.lotNo,
                productionDate: formData.productionDate || null,
                amount,
                remark: formData.remark || null,
              }
            : item
        )
      );
    } else {
      // --- Add new item ---
      const newSeq =
        localItems.length > 0
          ? Math.max(...localItems.map((i) => i.seq)) + 1
          : 1;

      const newItem: MaterialRequisitionItemDto = {
        id: `temp-${Date.now()}`, // temp id for new items
        seq: newSeq,
        materialCode: formData.materialCode,
        lotNo: formData.lotNo,
        productionDate: formData.productionDate || null,
        amount,
        remark: formData.remark || null,
      };
      setLocalItems((prev) => [...prev, newItem]);
    }

    setShowFormModal(false);
    setEditingIndex(null);
    setFormData(emptyForm);
    setFormErrors(null);
  };

  // --- DELETE ---
  const handleDeleteClick = (index: number) => {
    setDeletingIndex(index);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = () => {
    if (deletingIndex !== null) {
      setLocalItems((prev) => {
        const updated = prev.filter((_, i) => i !== deletingIndex);
        // Re-sequence
        return updated.map((item, i) => ({ ...item, seq: i + 1 }));
      });
    }
    setShowDeleteConfirm(false);
    setDeletingIndex(null);
  };

  // --- SAVE ALL (persist to API) ---
  const handleSaveAll = async () => {
    if (!detail) return;
    if (localItems.length === 0) {
      alert("กรุณาเพิ่มรายการเบิกอย่างน้อย 1 รายการ");
      return;
    }

    try {
      setIsSaving(true);
      const request: MaterialRequisitionSaveRequest = {
        jobOrderId: detail.jobOrderId,
        jobNo: detail.jobNo,
        productCode: detail.productCode,
        items: localItems.map((item) => ({
          id: item.id.startsWith("temp-") ? undefined : item.id,
          materialCode: item.materialCode ?? undefined,
          lotNo: item.lotNo ?? undefined,
          productionDate: item.productionDate ?? undefined,
          amount: item.amount ?? undefined,
          remark: item.remark ?? undefined,
        })),
      };

      if (isCreate) {
        await materialService.create(request);
      } else {
        await materialService.update(id, request);
      }

      // Reload after save
      await loadDetail();
    } catch {
      alert("เกิดข้อผิดพลาดในการบันทึกข้อมูล");
    } finally {
      setIsSaving(false);
    }
  };

  // --- Form input change handler ---
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors) setFormErrors(null);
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
    <div className="min-h-screen bg-[#f8f9fa] pb-20 font-sans text-slate-800">
      {/* --- 1. TOP HEADER BAR --- */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-8 py-5 shadow-sm">
        <div className="flex items-center space-x-4">
          <div className="rounded-xl bg-brand-500 p-2 text-white shadow-lg shadow-blue-200">
            <ClipboardList size={20} />
          </div>
          <div>
            <h1 className="leading-none text-xl font-bold tracking-tight text-slate-800 uppercase">
              {isCreate ? "สร้างใบเบิกวัตถุดิบ" : "แก้ไขใบเบิกวัตถุดิบ"}{" "}
              <span className="text-blue-700">
                {detail?.jobNo ?? ""}
              </span>
            </h1>
            <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
              {isCreate ? "Create Material Requisition" : "Edit Material Requisition"}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleSaveAll}
            disabled={isSaving}
            className="flex items-center space-x-2 rounded-xl border-b-4 border-blue-900 bg-brand-500 px-6 py-2 text-xs font-bold uppercase text-white shadow-md transition-all hover:bg-brand-700 active:scale-95 disabled:opacity-50"
          >
            <Save size={16} />
            <span>{isSaving ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</span>
          </button>
          <button
            onClick={handleBack}
            className="flex items-center space-x-2 rounded-xl border border-slate-200 bg-white px-6 py-2 text-xs font-bold uppercase text-slate-600 shadow-sm transition-all hover:bg-slate-50 active:scale-95"
          >
            <ChevronLeft size={16} /> <span>Back to list</span>
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-500 p-6 lg:p-8">
        {/* --- 2. INFORMATION CARDS --- */}
        <div className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Job Information */}
          <InfoCard
            title="Job Information"
            icon={<Settings size={18} className="text-blue-600" />}
          >
            <DetailRow
              label="Job No."
              value={detail?.jobNo}
              color="text-blue-600"
              isStrong
            />
            <DetailRow
              label="วันที่สั่งผลิต"
              value={detail?.orderDate ?? "-"}
              isStrong
            />
            <DetailRow label="รหัสสินค้า" value={detail?.productCode ?? "-"} isStrong />
            <DetailRow
              label="จำนวนสั่งผลิต"
              value={detail?.orderQty != null ? detail.orderQty.toLocaleString() : "-"}
              isStrong
            />
          </InfoCard>

          {/* Material Information */}
          <InfoCard
            title="Material Information"
            icon={<Layers size={18} className="text-indigo-600" />}
          >
            <DetailRow
              label="รหัสวัตถุดิบ"
              value={localItems.length > 0 ? (localItems[0].materialCode ?? "-") : "-"}
              isStrong
            />
            <DetailRow label="จำนวนรายการ" value={`${localItems.length} รายการ`} />
            <DetailRow
              label="เบิกรวม"
              value={`${localItems.reduce((sum, i) => sum + (i.amount ?? 0), 0)} ม้วน`}
            />
          </InfoCard>

          {/* Item Specifications */}
          <InfoCard
            title="Item Specifications"
            icon={<Package size={18} className="text-emerald-600" />}
          >
            <DetailRow label="สถานะ" value={detail?.statusName ?? "-"} isStrong />
            <DetailRow label="รหัสย่อ" value={detail?.shortCode ?? "-"} />
          </InfoCard>
        </div>

        {/* --- 3. REQUISITION ITEMS TABLE --- */}
        <div className="mb-10 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
          <div className="flex items-center justify-between border-b border-slate-300 bg-[#f1f3f5] px-8 py-4">
            <h3 className="flex items-center text-sm font-bold uppercase tracking-wider text-slate-700">
              <Layers size={18} className="mr-2" /> รายการเบิกวัตถุดิบ
            </h3>
            <button
              onClick={handleAddClick}
              className="flex items-center space-x-2 rounded-lg border-b-4 border-blue-900 bg-brand-500 px-5 py-2.5 text-sm font-medium uppercase text-white shadow-md transition-all hover:bg-brand-700 active:scale-95"
            >
              <Plus size={14} /> <span>เพิ่มรายการเบิก</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr className="divide-x divide-slate-200 text-[11px] font-bold text-slate-500">
                  <th className="w-28 px-6 py-4 text-center">Tool</th>
                  <th className="w-20 px-4 py-4 text-center">ลำดับที่</th>
                  <th className="px-6 py-4">รหัสวัตถุดิบ</th>
                  <th className="px-6 py-4">Lot No.</th>
                  <th className="px-6 py-4 text-center">วันที่ผลิตวัตถุดิบ</th>
                  <th className="px-6 py-4 text-center">จำนวน (ม้วน)</th>
                  <th className="px-6 py-4">หมายเหตุ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm font-medium">
                {localItems.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-sm text-slate-400">
                      ยังไม่มีรายการเบิกวัตถุดิบ กดปุ่ม &quot;เพิ่มรายการเบิก&quot; เพื่อเริ่มสร้าง
                    </td>
                  </tr>
                )}
                {localItems.map((item, index) => (
                  <tr
                    key={item.id}
                    className="divide-x divide-slate-100 transition-colors hover:bg-blue-50/20"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => handleEditClick(index)}
                          className="rounded-lg border border-blue-100 bg-blue-50 p-2 text-blue-600 shadow-sm transition-all hover:bg-blue-600 hover:text-white"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(index)}
                          className="rounded-lg border border-red-100 bg-red-50 p-2 text-red-500 shadow-sm transition-all hover:bg-red-600 hover:text-white"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center font-bold text-slate-400">
                      {item.seq}
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-800">
                      {item.materialCode ?? "-"}
                    </td>
                    <td className="px-6 py-4 text-slate-700">{item.lotNo ?? "-"}</td>
                    <td className="px-6 py-4 text-center text-slate-500">
                      {item.productionDate ?? "-"}
                    </td>
                    <td className="px-6 py-4 text-center font-bold text-orange-600">
                      {item.amount ?? 0}
                    </td>
                    <td className="px-6 py-4 text-xs italic text-slate-400">
                      {item.remark ?? "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* --- ADD / EDIT MODAL --- */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl animate-in zoom-in-95 overflow-hidden rounded-3xl bg-white shadow-2xl duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between bg-brand-500 p-6 text-white">
              <h3 className="flex items-center font-bold uppercase tracking-tight">
                {editingIndex !== null ? (
                  <>
                    <Edit2 size={18} className="mr-2" /> แก้ไขรายการเบิกวัตถุดิบ
                  </>
                ) : (
                  <>
                    <Plus size={18} className="mr-2" /> เพิ่มรายการเบิกวัตถุดิบ
                  </>
                )}
              </h3>
              <button
                onClick={() => setShowFormModal(false)}
                className="rounded-lg p-1 hover:bg-white/20"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="space-y-6 p-8">
              {formErrors && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-600">
                  {formErrors}
                </div>
              )}

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {/* Material Code */}
                <div>
                  <label className="mb-2 flex items-center text-[11px] font-bold uppercase tracking-tight text-slate-500">
                    <Layers className="mr-2 h-4 w-4 text-blue-500" /> รหัสวัตถุดิบ *
                  </label>
                  <div className="group relative">
                    <select
                      name="materialCode"
                      className="w-full appearance-none rounded-xl border border-gray-300 bg-white p-4 text-sm font-bold shadow-sm outline-none transition-all focus:ring-2 focus:ring-blue-500"
                      value={formData.materialCode}
                      onChange={handleInputChange}
                    >
                      <option value="" disabled>
                        เลือกรายการรหัสวัตถุดิบ
                      </option>
                      <option value="5B660055FB">5B660055FB</option>
                      <option value="5T660055FT">5T660055FT</option>
                      <option value="5A660055FA">5A660055FA</option>
                      <option value="5C660055FC">5C660055FC</option>
                      <option value="5D660055FD">5D660055FD</option>
                    </select>
                    <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-500">
                      <ChevronDown size={18} />
                    </div>
                  </div>
                </div>

                {/* Lot No */}
                <div>
                  <label className="mb-2 flex items-center text-[11px] font-bold tracking-tight text-slate-500">
                    <Hash className="mr-2 h-4 w-4 text-blue-500" /> Lot No. *
                  </label>
                  <input
                    type="text"
                    name="lotNo"
                    placeholder="ระบุหมายเลข Lot"
                    className="w-full rounded-xl border border-gray-300 p-4 text-sm font-bold shadow-sm outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.lotNo}
                    onChange={handleInputChange}
                  />
                </div>

                {/* Production Date */}
                <div>
                  <label className="mb-2 flex items-center text-[11px] font-bold uppercase tracking-tight text-slate-500">
                    <Calendar className="mr-2 h-4 w-4 text-blue-500" /> วันที่ผลิตวัตถุดิบ
                  </label>
                  <input
                    type="date"
                    name="productionDate"
                    className="w-full rounded-xl border border-gray-300 p-4 text-sm font-bold shadow-sm outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.productionDate}
                    onChange={handleInputChange}
                  />
                </div>

                {/* Amount */}
                <div>
                  <label className="mb-2 block text-[11px] font-bold uppercase tracking-tight text-slate-500">
                    จำนวน (ม้วน) *
                  </label>
                  <input
                    type="number"
                    name="amount"
                    placeholder="0"
                    className="w-full rounded-xl border border-gray-300 p-4 text-2xl font-black text-blue-600 shadow-sm outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.amount}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              {/* Remark */}
              <div>
                <label className="mb-2 flex items-center text-[11px] font-bold uppercase tracking-tight text-slate-500">
                  <FileText className="mr-2 h-4 w-4 text-blue-500" /> หมายเหตุ / REMARK
                </label>
                <textarea
                  name="remark"
                  rows={3}
                  className="w-full rounded-xl border border-gray-300 p-4 text-sm font-bold shadow-sm outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="ระบุข้อมูลเพิ่มเติม (ถ้ามี)"
                  value={formData.remark}
                  onChange={handleInputChange}
                ></textarea>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end space-x-3 bg-slate-50 p-6">
              <button
                onClick={() => setShowFormModal(false)}
                className="rounded-xl px-6 py-2 font-bold text-slate-500 transition-all hover:bg-slate-100"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleFormSave}
                className="flex items-center space-x-2 rounded-xl bg-blue-600 px-8 py-2 font-bold text-white shadow-lg shadow-blue-200 hover:bg-blue-700"
              >
                <Save size={16} />
                <span>{editingIndex !== null ? "บันทึกการแก้ไข" : "เพิ่มรายการ"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- DELETE CONFIRM MODAL --- */}
      {showDeleteConfirm && deletingIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs rounded-3xl bg-white p-8 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500">
              <Trash2 size={32} />
            </div>
            <h3 className="mb-2 text-lg font-bold text-slate-800">
              ยืนยันการลบรายการ?
            </h3>
            <p className="mb-2 text-sm text-slate-500">
              ลำดับที่ {localItems[deletingIndex]?.seq} — {localItems[deletingIndex]?.materialCode ?? "-"}
            </p>
            <p className="mb-6 text-xs text-slate-400">
              หากลบแล้วข้อมูลนี้จะไม่สามารถเรียกคืนได้
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeletingIndex(null);
                }}
                className="rounded-xl bg-slate-100 py-2.5 font-bold text-slate-500"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="rounded-xl bg-red-600 py-2.5 font-bold text-white shadow-lg shadow-red-200"
              >
                ยืนยัน
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Sub-components (Info Cards) ---

interface InfoCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onEdit?: () => void;
}

const InfoCard: React.FC<InfoCardProps> = ({
  title,
  icon,
  children,
  onEdit,
}) => (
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
          className="rounded-lg bg-blue-600 p-1.5 text-white shadow-md transition-all hover:bg-blue-700 active:scale-90"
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
    <span
      className={`text-sm font-bold ${isStrong ? "font-black" : ""} ${color}`}
    >
      {value || "-"}
    </span>
  </div>
);
