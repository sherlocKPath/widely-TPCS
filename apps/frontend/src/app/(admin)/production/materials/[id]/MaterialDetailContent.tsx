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
  Save,
  Edit3,
  Package,
  Hash,
  Calendar,
  FileText,
  X,
  ChevronDown,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { materialService } from "@/services/materialService";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import type {
  MaterialRequisitionDetailDto,
  MaterialRequisitionItemDto,
  MaterialRequisitionSaveRequest,
} from "@/types/production";

interface MaterialDetailContentProps {
  id: string;
}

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

export default function MaterialDetailContent({
  id,
}: MaterialDetailContentProps) {
  const router = useRouter();
  const [detail, setDetail] = useState<MaterialRequisitionDetailDto | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- Local items state ---
  const [localItems, setLocalItems] = useState<MaterialRequisitionItemDto[]>(
    [],
  );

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

  const handleAddClick = () => {
    setEditingIndex(null);
    setFormData(emptyForm);
    setFormErrors(null);
    setShowFormModal(true);
  };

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

  const handleFormSave = () => {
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
            : item,
        ),
      );
    } else {
      const newSeq =
        localItems.length > 0
          ? Math.max(...localItems.map((i) => i.seq)) + 1
          : 1;

      const newItem: MaterialRequisitionItemDto = {
        id: `temp-${Date.now()}`,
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

  const handleDeleteClick = (index: number) => {
    setDeletingIndex(index);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = () => {
    if (deletingIndex !== null) {
      setLocalItems((prev) => {
        const updated = prev.filter((_, i) => i !== deletingIndex);
        return updated.map((item, i) => ({ ...item, seq: i + 1 }));
      });
    }
    setShowDeleteConfirm(false);
    setDeletingIndex(null);
  };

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

      await loadDetail();
    } catch {
      alert("เกิดข้อผิดพลาดในการบันทึกข้อมูล");
    } finally {
      setIsSaving(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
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
          className={`${btn.base} ${btn.md} ${btn.secondary}`}
        >
          กลับไปหน้ารายการ
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] pb-20 font-sans text-slate-800 dark:bg-gray-900 dark:text-gray-200">
      {/* --- 1. TOP HEADER BAR --- */}
      {/* Adjusted padding and margins to align with sidebar/topbar */}
      <div className="sticky top-0 z-30 mb-6 flex items-center justify-between border-b border-gray-200 bg-white px-6 py-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 lg:px-8">
        <div className="flex items-center space-x-4">
          <div className="rounded-xl bg-brand-500 p-2 text-white shadow-lg shadow-blue-200 dark:shadow-none">
            <ClipboardList size={20} />
          </div>
          <div>
            <h1 className="leading-none text-xl font-bold tracking-tight text-slate-800 uppercase dark:text-white">
              {isCreate ? "สร้างใบเบิกวัตถุดิบ" : "แก้ไขใบเบิกวัตถุดิบ"}{" "}
              <span className="text-brand-600 dark:text-brand-400">
                {detail?.jobNo ?? ""}
              </span>
            </h1>
            <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-gray-500">
              {isCreate
                ? "Create Material Requisition"
                : "Edit Material Requisition"}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleSaveAll}
            disabled={isSaving}
            className={`${btn.base} ${btn.md} ${btn.primary} px-6 uppercase`}
          >
            <Save size={16} />
            <span>{isSaving ? "Saving..." : "Save & Exit"}</span>
          </button>
          <button
            onClick={handleBack}
            className={`${btn.base} ${btn.md} ${btn.secondary} uppercase`}
          >
            <ChevronLeft size={16} /> <span>Back to list</span>
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-500 px-6 lg:px-8">
        {/* --- 2. INFORMATION CARDS --- */}
        <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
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
            <DetailRow
              label="รหัสสินค้า"
              value={detail?.productCode ?? "-"}
              isStrong
            />
            <DetailRow
              label="จำนวนสั่งผลิต"
              value={
                detail?.orderQty != null
                  ? detail.orderQty.toLocaleString()
                  : "-"
              }
              isStrong
            />
          </InfoCard>

          <InfoCard
            title="Material Information"
            icon={<Layers size={18} className="text-indigo-600" />}
          >
            <DetailRow
              label="รหัสวัตถุดิบ"
              value={
                localItems.length > 0
                  ? localItems[0].materialCode ?? "-"
                  : "-"
              }
              isStrong
            />
            <DetailRow
              label="จำนวนรายการ"
              value={`${localItems.length} รายการ`}
            />
            <DetailRow
              label="เบิกรวม"
              value={`${localItems.reduce((sum, i) => sum + (i.amount ?? 0), 0)} ม้วน`}
            />
          </InfoCard>

          <InfoCard
            title="Item Specifications"
            icon={<Package size={18} className="text-emerald-600" />}
          >
            <DetailRow
              label="สถานะ"
              value={detail?.statusName ?? "-"}
              isStrong
            />
            <DetailRow label="รหัสย่อ" value={detail?.shortCode ?? "-"} />
          </InfoCard>
        </div>

        {/* --- 3. REQUISITION ITEMS TABLE --- */}
        <div className={dt.wrapper}>
          <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50/50 px-6 py-4 dark:border-gray-700 dark:bg-white/[0.02]">
            <h3 className="flex items-center gap-2 text-sm font-bold text-gray-700 uppercase dark:text-gray-200">
              <Layers size={18} /> รายการเบิกวัตถุดิบ
            </h3>
            <button
              onClick={handleAddClick}
              className={`${btn.base} ${btn.sm} ${btn.primary} uppercase`}
            >
              <Plus size={14} /> <span>เพิ่มรายการเบิก</span>
            </button>
          </div>
          <div className={dt.scrollArea}>
            <table className={dt.table}>
              <thead className={dt.thead}>
                <tr>
                  <th className={`${dt.thCenter} w-28`}>Tool</th>
                  <th className={`${dt.thCenter} w-20`}>ลำดับที่</th>
                  <th className={dt.th}>รหัสวัตถุดิบ</th>
                  <th className={dt.th}>Lot No.</th>
                  <th className={dt.thCenter}>วันที่ผลิตวัตถุดิบ</th>
                  <th className={dt.thCenter}>จำนวน (ม้วน)</th>
                  <th className={dt.th}>หมายเหตุ</th>
                </tr>
              </thead>
              <tbody className={dt.tbody}>
                {localItems.length === 0 && (
                  <tr>
                    <td colSpan={7} className={dt.empty}>
                      ยังไม่มีรายการเบิกวัตถุดิบ กดปุ่ม
                      &quot;เพิ่มรายการเบิก&quot; เพื่อเริ่มสร้าง
                    </td>
                  </tr>
                )}
                {localItems.map((item, index) => (
                  <tr key={item.id} className={dt.tr}>
                    <td className={dt.td}>
                      {/* --- CUSTOM TOOL BUTTONS (Not using btn.icon) --- */}
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => handleEditClick(index)}
                          className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-600 shadow-sm transition-all hover:bg-blue-600 hover:text-white dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                          title="Edit"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(index)}
                          className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-600 shadow-sm transition-all hover:bg-red-600 hover:text-white dark:border-red-800 dark:bg-red-900/30 dark:text-red-400"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                    <td className={`${dt.tdCenter} font-bold text-gray-400`}>
                      {item.seq}
                    </td>
                    <td
                      className={`${dt.td} font-bold text-gray-800 dark:text-gray-200`}
                    >
                      {item.materialCode ?? "-"}
                    </td>
                    <td className={dt.td}>{item.lotNo ?? "-"}</td>
                    <td className={dt.tdCenter}>
                      {item.productionDate ?? "-"}
                    </td>
                    <td
                      className={`${dt.tdCenter} font-bold text-orange-600 dark:text-orange-400`}
                    >
                      {item.amount ?? 0}
                    </td>
                    <td className={`${dt.td} text-xs italic text-gray-400`}>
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
        <Modal
          isOpen={showFormModal}
          onClose={() => setShowFormModal(false)}
          showCloseButton={false}
          className="max-w-2xl"
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-[#004a99] p-6 text-white">
            <h3 className="flex items-center text-lg font-black tracking-tight uppercase">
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
              className="rounded-full p-2 transition-colors hover:bg-white/20"
            >
              <X size={20} />
            </button>
          </div>

          {/* Modal Body */}
          <div className="space-y-6 p-8">
            {formErrors && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                {formErrors}
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Material Code */}
              <div className={form.field}>
                <label className={form.label}>รหัสวัตถุดิบ *</label>
                <div className="relative">
                  <select
                    name="materialCode"
                    className={form.select}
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
                  {/* <div className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-gray-400">
                    <ChevronDown size={18} />
                  </div> */}
                </div>
              </div>

              {/* Lot No */}
              <div className={form.field}>
                <label className={form.label}>Lot No. *</label>
                <input
                  type="text"
                  name="lotNo"
                  placeholder="ระบุหมายเลข Lot"
                  className={form.input}
                  value={formData.lotNo}
                  onChange={handleInputChange}
                />
              </div>

              {/* Production Date */}
              <div className={form.field}>
                <label className={form.label}>วันที่ผลิตวัตถุดิบ</label>
                <input
                  type="date"
                  name="productionDate"
                  className={form.input}
                  value={formData.productionDate}
                  onChange={handleInputChange}
                />
              </div>

              {/* Amount */}
              <div className={form.field}>
                <label className={form.label}>จำนวน (ม้วน) *</label>
                <input
                  type="number"
                  name="amount"
                  placeholder="0"
                  className={`${form.input} text-xl font-black text-brand-600 dark:text-brand-400`}
                  value={formData.amount}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            {/* Remark */}
            <div className={form.field}>
              <label className={form.label}>หมายเหตุ / REMARK</label>
              <textarea
                name="remark"
                rows={3}
                className={`${form.input} h-auto`}
                placeholder="ระบุข้อมูลเพิ่มเติม (ถ้ามี)"
                value={formData.remark}
                onChange={handleInputChange}
              ></textarea>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex justify-end space-x-3 border-t border-slate-200 bg-slate-50 p-6 dark:border-gray-700 dark:bg-gray-800">
            <button
              onClick={() => setShowFormModal(false)}
              className={`${btn.base} ${btn.md} ${btn.secondary} tracking-widest uppercase`}
            >
              ยกเลิก
            </button>
            <button
              onClick={handleFormSave}
              className={`${btn.base} ${btn.md} ${btn.primary} px-8 uppercase`}
            >
              <Save size={16} />
              <span>
                {editingIndex !== null ? "บันทึกการแก้ไข" : "เพิ่มรายการ"}
              </span>
            </button>
          </div>
        </Modal>
      )}

      {/* --- DELETE CONFIRM MODAL --- */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        showCloseButton={false}
        className="max-w-sm"
      >
        <div className="p-6 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-900/20 dark:text-red-400">
            <Trash2 size={32} />
          </div>
          <h3 className="mb-2 text-lg font-bold text-slate-800 dark:text-white">
            ยืนยันการลบรายการ?
          </h3>
          <p className="mb-2 text-sm text-slate-500 dark:text-gray-400">
            {deletingIndex !== null && localItems[deletingIndex]
              ? `ลำดับที่ ${localItems[deletingIndex].seq} — ${localItems[deletingIndex].materialCode}`
              : "รายการนี้"}
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                setShowDeleteConfirm(false);
                setDeletingIndex(null);
              }}
              className={`${btn.base} ${btn.md} ${btn.secondary} w-full`}
            >
              ยกเลิก
            </button>
            <button
              onClick={handleDeleteConfirm}
              className={`${btn.base} ${btn.md} ${btn.danger} w-full`}
            >
              ยืนยัน
            </button>
          </div>
        </div>
      </Modal>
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
  <div className="relative rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:shadow-md dark:border-gray-700 dark:bg-gray-800">
    <div className="mb-4 flex items-center justify-between border-b border-slate-50 pb-3 dark:border-gray-700">
      <div className="flex items-center space-x-3">
        {icon}
        <h4 className="text-[10px] font-black tracking-widest text-slate-400 uppercase dark:text-gray-500">
          {title}
        </h4>
      </div>

      {onEdit && (
        <button
          onClick={onEdit}
          // ปุ่มแก้ไขใน Card: ปรับเป็นปุ่มเล็กๆ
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
  color = "text-slate-700 dark:text-gray-300",
}) => (
  <div className="group flex items-center justify-between">
    <span className="text-[10px] font-bold tracking-tighter text-slate-400 uppercase dark:text-gray-500">
      {label}
    </span>
    <span
      className={`text-sm font-bold ${isStrong ? "font-black" : ""} ${color}`}
    >
      {value || "-"}
    </span>
  </div>
);