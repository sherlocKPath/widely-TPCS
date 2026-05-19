"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { usePathname } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import {
  PlusIcon,
  PencilIcon,
  TrashBinIcon,
  CloseIcon,
} from "@/icons";
import Pagination from "@/components/ui/pagination/Pagination";
import TableLoader from "@/components/ui/TableLoader";
import { Input } from "@/components/ui/input";
import { TimePickerModal } from "@/components/ui/TimePickerModal";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Clock, RotateCcw, Search, ChevronUp, ChevronDown, X } from "lucide-react";
import { usePermission } from "@/hooks/usePermission";
import { shiftService } from "@/services/shiftService";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import type { ApiResponse } from "@/types/auth";
import type {
  ShiftListItem,
  CreateShiftRequest,
  UpdateShiftRequest,
} from "@/types/shift";
import { toast } from "sonner";
import { validateShiftForm } from "@/lib/validationForm";

const ITEMS_PER_PAGE = 8;




const EMPTY_FORM: CreateShiftRequest = {
  name: "",
  startTime: "",
  endTime: "",
  isActive: true,
  description: "",
};

function readUrlState(): { page: number; search: string } {
  if (typeof window === "undefined") {
    return { page: 1, search: "" };
  }
  const params = new URLSearchParams(window.location.search);
  const page = Math.max(1, parseInt(params.get("page") || "1", 10) || 1);
  return { page, search: params.get("q") || "" };
}

export default function ShiftContent() {
  const pathname = usePathname();
  const { canCreate, canEdit, canDelete } = usePermission("/master-data/shift");
  const [shiftList, setShiftList] = useState<ShiftListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(() => readUrlState().page);

  // Search
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [appliedSearch, setAppliedSearch] = useState(() => readUrlState().search);
  const [searchText, setSearchText] = useState(appliedSearch);

  useEffect(() => {
    const params = new URLSearchParams();
    if (currentPage > 1) params.set("page", String(currentPage));
    if (appliedSearch) params.set("q", appliedSearch);
    const qs = params.toString();
    const newUrl = qs ? `${pathname}?${qs}` : pathname;
    const current = window.location.pathname + window.location.search;
    if (current !== newUrl) {
      window.history.replaceState(null, "", newUrl);
    }
  }, [currentPage, appliedSearch, pathname]);

  // Create
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newShift, setNewShift] = useState<CreateShiftRequest>(EMPTY_FORM);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");

  // Edit
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTarget, setEditTarget] = useState<ShiftListItem | null>(null);
  const [editForm, setEditForm] = useState<UpdateShiftRequest>({});
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ShiftListItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // ---- Fetch ----
  const fetchShifts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await shiftService.getAll();
      if (res.data.success && res.data.data) {
        setShiftList(res.data.data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchShifts();
  }, [fetchShifts]);

  // ---- Filter ----
  const filteredList = useMemo(() => {
    if (!appliedSearch) return shiftList;
    const term = appliedSearch.toLowerCase();
    return shiftList.filter(
      (s) =>
        s.name.toLowerCase().includes(term) ||
        (s.description ?? "").toLowerCase().includes(term),
    );
  }, [shiftList, appliedSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / ITEMS_PER_PAGE));
  const paginatedList = filteredList.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  // ---- Search Handlers ----
  const handleSearch = () => {
    setAppliedSearch(searchText);
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setSearchText("");
    setAppliedSearch("");
    setCurrentPage(1);
  };

  // ---- Create Handler ----
  const handleCreate = async () => {
    const error = validateShiftForm(newShift.name, newShift.startTime, newShift.endTime);
    if (error) {
      setCreateError(error);
      toast.error(error);
      return;
    }
    try {
      setCreateLoading(true);
      setCreateError("");
      const res = await shiftService.create(newShift);
      if (res.data.success) {
        setShowCreateModal(false);
        setNewShift(EMPTY_FORM);
        fetchShifts();
        toast.success("เพิ่มกะผลิตสำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      let msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการบันทึกข้อมูล";
      if (msg.includes("TimeOnly")) msg = "รูปแบบเวลาไม่ถูกต้อง กรุณาระบุเวลาให้ครบทั้งเวลาเริ่มและเวลาสิ้นสุด (ตัวอย่าง: 08:00)";
      setCreateError(msg);
      toast.error(msg);
    } finally {
      setCreateLoading(false);
    }
  };

  // ---- Edit Handlers ----
  const handleEditClick = (item: ShiftListItem) => {
    setEditError("");
    setEditTarget(item);
    setEditForm({ ...item, description: item.description ?? "" });
    setShowEditModal(true);
  };

  const handleEditSave = async () => {
    if (!editTarget) return;

    const error = validateShiftForm(editForm.name ?? "", editForm.startTime ?? "", editForm.endTime ?? "");
    if (error) {
      setEditError(error);
      toast.error(error);
      return;
    }

    try {
      setEditLoading(true);
      setEditError("");
      const res = await shiftService.update(editTarget.id, editForm);
      if (res.data.success) {
        setShowEditModal(false);
        setEditTarget(null);
        fetchShifts();
        toast.success("แก้ไขข้อมูลกะผลิตสำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      let msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการแก้ไขข้อมูล";
      if (msg.includes("TimeOnly")) msg = "รูปแบบเวลาไม่ถูกต้อง กรุณาระบุเวลาให้ครบทั้งเวลาเริ่มและเวลาสิ้นสุด (ตัวอย่าง: 08:00)";
      setEditError(msg);
      toast.error(msg);
    } finally {
      setEditLoading(false);
    }
  };

  // ---- Delete Handlers ----
  const handleDeleteClick = (item: ShiftListItem) => {
    setDeleteTarget(item);
    setDeleteError("");
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteLoading(true);
      setDeleteError("");
      const res = await shiftService.delete(deleteTarget.id);
      if (res.data.success) {
        setShowDeleteModal(false);
        setDeleteTarget(null);
        fetchShifts();
        toast.success("ลบกะผลิตสำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      const msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการลบ";
      setDeleteError(msg);
      toast.error(msg);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-4 p-4 md:p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-brand-500">
            <Clock className="h-8 w-8" />
          </span>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-white/90">
            จัดการข้อมูลกะผลิต
          </h2>
        </div>
        {canCreate && (
          <button
            onClick={() => {
              setCreateError("");
              setNewShift({ name: "", startTime: "", endTime: "", description: "", isActive: true });
              setShowCreateModal(true);
            }}
            className="bg-brand-500 hover:bg-brand-600 flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-md transition active:scale-95"
          >
            <PlusIcon />
            <span>เพิ่มกะผลิต</span>
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className={dt.wrapper}>
        {/* Search Bar */}
        <div
          onClick={() => setIsSearchExpanded(!isSearchExpanded)}
          className={dt.searchBar}
        >
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
            <Search className="text-brand-500 h-4 w-4" />
            <span className="text-sm font-bold">ค้นหา</span>
          </div>
          {isSearchExpanded ? (
            <ChevronUp className="h-4 w-4 text-gray-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-gray-500" />
          )}
        </div>

        {/* Search Form */}
        {isSearchExpanded && (
          <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }} className={dt.searchForm}>
            <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">ชื่อกะ / คำอธิบาย</Label>
                <Input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  type="text"
                  placeholder="ระบุชื่อกะหรือคำอธิบาย"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleClearSearch}
              >
                <RotateCcw className="h-4 w-4" />
                ล้างค่า
              </Button>
              <Button type="submit">
                <Search className="h-4 w-4" />
                ค้นหา
              </Button>
            </div>
          </form>
        )}

        {/* Table */}
        <div className={dt.scrollArea}>
          <table className={dt.table}>
            <thead className={dt.thead}>
              <tr>
                <th className={`${dt.thCenter} w-12 border-r border-gray-200 dark:border-gray-700`}>ลำดับ</th>
                <th className={`${dt.th} w-40 border-r border-gray-200 dark:border-gray-700`}>ชื่อกะ</th>
                <th className={`${dt.thCenter} w-32 border-r border-gray-200 dark:border-gray-700`}>เวลาเริ่ม</th>
                <th className={`${dt.thCenter} w-32 border-r border-gray-200 dark:border-gray-700`}>เวลาสิ้นสุด</th>
                <th className={`${dt.thCenter} w-28 border-r border-gray-200 dark:border-gray-700`}>สถานะ</th>
                <th className={`${dt.th} border-r border-gray-200 dark:border-gray-700`}>คำอธิบาย</th>
                <th className={`${dt.thCenter} w-28`}>จัดการ</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {loading ? (
                <TableLoader colSpan={7} />
              ) : paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={7} className={dt.empty}>
                    ไม่พบข้อมูลกะผลิต
                  </td>
                </tr>
              ) : (
                paginatedList.map((item, index) => (
                  <tr key={item.id} className={dt.tr}>
                    <td className={`${dt.tdCenter} border-r border-gray-100 dark:border-gray-800`}>
                      <span className="text-xs font-bold text-gray-400">
                        {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                      </span>
                    </td>
                    <td className={`${dt.td} border-r border-gray-100 dark:border-gray-800`}>
                      <span className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-sm font-semibold text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                        {item.name}
                      </span>
                    </td>
                    <td className={`${dt.tdCenter} border-r border-gray-100 dark:border-gray-800`}>
                      <span className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-400">
                        {item.startTime}
                      </span>
                    </td>
                    <td className={`${dt.tdCenter} border-r border-gray-100 dark:border-gray-800`}>
                      <span className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-400">
                        {item.endTime}
                      </span>
                    </td>
                    <td className={`${dt.tdCenter} border-r border-gray-100 dark:border-gray-800`}>
                      {item.isActive ? (
                        <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-400">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-500 dark:bg-gray-700 dark:text-gray-400">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className={`${dt.td} border-r border-gray-100 dark:border-gray-800`}>
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {item.description ?? "-"}
                      </span>
                    </td>
                    <td className={dt.td}>
                      <div className="flex justify-center space-x-2">
                        {canEdit && (
                          <button
                            onClick={() => handleEditClick(item)}
                            className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-700 dark:bg-blue-900/30"
                            title="แก้ไขข้อมูลกะผลิต"
                          >
                            <PencilIcon />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDeleteClick(item)}
                            className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90 dark:border-red-700 dark:bg-red-900/30"
                            title="ลบกะผลิต"
                          >
                            <TrashBinIcon />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={filteredList.length}
          pageSize={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* ── Create Modal ── */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        showCloseButton={false}
        disableClickOutside={true}
        className="max-w-lg"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Clock className="h-5 w-5" />
            <h3 className="text-lg font-black tracking-tight uppercase">
              เพิ่มกะผลิตใหม่
            </h3>
          </div>
          <button
            onClick={() => setShowCreateModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/10"
          >
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-8">
          <div className={form.field}>
            <Label className={form.label}>ชื่อกะ *</Label>
            <Input
              type="text"
              value={newShift.name}
              onChange={(e) => setNewShift({ ...newShift, name: e.target.value })}
              placeholder="ตัวอย่าง : A (กะเช้า)"
              className={form.input}
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className={form.field}>
              <Label className={form.label}>เวลาเริ่ม *</Label>
              <TimePickerModal
                value={newShift.startTime}
                onChange={(val) => setNewShift({ ...newShift, startTime: val })}
                className={form.input}
              />
            </div>
            <div className={form.field}>
              <Label className={form.label}>เวลาสิ้นสุด *</Label>
              <TimePickerModal
                value={newShift.endTime}
                onChange={(val) => setNewShift({ ...newShift, endTime: val })}
                className={form.input}
              />
            </div>
          </div>

          <div className={form.field}>
            <Label className={form.label}>คำอธิบาย</Label>
            <Input
              type="text"
              value={newShift.description}
              onChange={(e) => setNewShift({ ...newShift, description: e.target.value })}
              placeholder="ตัวอย่าง : A (กะเช้า 08:00-16:00)"
              className={form.input}
            />
          </div>

          <div className={form.field}>
            <Label className={form.label}>สถานะ</Label>
            <div
              onClick={() =>
                setNewShift({ ...newShift, isActive: !newShift.isActive })
              }
              className={`flex h-[42px] w-full cursor-pointer items-center justify-between rounded-xl border px-4 transition-all ${newShift.isActive
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-slate-200 bg-slate-50 text-slate-500"
                }`}
            >
              <span className="text-sm font-bold">
                {newShift.isActive ? "Active" : "Inactive"}
              </span>
              <div
                className={`relative h-6 w-11 rounded-full transition-colors ${newShift.isActive ? "bg-emerald-500" : "bg-slate-300"
                  }`}
              >
                <span
                  className={`absolute top-1 left-1 h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${newShift.isActive ? "translate-x-5" : "translate-x-0"
                    }`}
                />
              </div>
            </div>
          </div>

          {createError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
              {createError}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
          <button
            onClick={() => setShowCreateModal(false)}
            className={`${btn.base} ${btn.md} ${btn.secondary} flex-1 uppercase`}
          >
            ยกเลิก
          </button>
          <button
            onClick={handleCreate}
            disabled={createLoading || !newShift.name.trim() || !newShift.startTime || !newShift.endTime}
            className={`${btn.base} ${btn.md} ${btn.primary} flex-1 uppercase`}
          >
            <span>{createLoading ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</span>
          </button>
        </div>
      </Modal>

      {/* ── Edit Modal ── */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        showCloseButton={false}
        disableClickOutside={true}
        className="max-w-lg"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Clock className="h-5 w-5" />
            <h3 className="text-lg font-black tracking-tight uppercase">
              แก้ไขข้อมูลกะผลิต
            </h3>
          </div>
          <button
            onClick={() => setShowEditModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/10"
          >
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-8">
          <div className={form.field}>
            <Label className={form.label}>ชื่อกะ*</Label>
            <Input
              type="text"
              value={editForm.name ?? ""}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              placeholder="ตัวอย่าง: กะเช้า"
              className={form.input}
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className={form.field}>
              <Label className={form.label}>เวลาเริ่ม*</Label>
              <TimePickerModal
                value={editForm.startTime ?? ""}
                onChange={(val) => setEditForm({ ...editForm, startTime: val })}
                className={form.input}
              />
            </div>
            <div className={form.field}>
              <Label className={form.label}>เวลาสิ้นสุด*</Label>
              <TimePickerModal
                value={editForm.endTime ?? ""}
                onChange={(val) => setEditForm({ ...editForm, endTime: val })}
                className={form.input}
              />
            </div>
          </div>

          <div className={form.field}>
            <Label className={form.label}>คำอธิบาย</Label>
            <Input
              type="text"
              value={editForm.description ?? ""}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              placeholder="ตัวอย่าง: กะเช้า 08:00-16:00"
              className={form.input}
            />
          </div>

          <div className={form.field}>
            <Label className={form.label}>สถานะ</Label>
            <div
              onClick={() =>
                setEditForm({ ...editForm, isActive: !(editForm.isActive ?? true) })
              }
              className={`flex h-[42px] w-full cursor-pointer items-center justify-between rounded-xl border px-4 transition-all ${(editForm.isActive ?? true)
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-slate-200 bg-slate-50 text-slate-500"
                }`}
            >
              <span className="text-sm font-bold">
                {(editForm.isActive ?? true) ? "Active" : "Inactive"}
              </span>
              <div
                className={`relative h-6 w-11 rounded-full transition-colors ${(editForm.isActive ?? true) ? "bg-emerald-500" : "bg-slate-300"
                  }`}
              >
                <span
                  className={`absolute top-1 left-1 h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${(editForm.isActive ?? true) ? "translate-x-5" : "translate-x-0"
                    }`}
                />
              </div>
            </div>
          </div>

          {editError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
              {editError}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
          <button
            onClick={() => setShowEditModal(false)}
            className={`${btn.base} ${btn.md} ${btn.secondary} flex-1 uppercase`}
          >
            ยกเลิก
          </button>
          <button
            onClick={handleEditSave}
            disabled={editLoading || !(editForm.name ?? "").trim() || !(editForm.startTime ?? "") || !(editForm.endTime ?? "")}
            className={`${btn.base} ${btn.md} ${btn.primary} flex-1 uppercase`}
          >
            <span>{editLoading ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</span>
          </button>
        </div>
      </Modal>

      {/* ── Delete Modal ── */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        showCloseButton={false}
        disableClickOutside={true}
        className="max-w-sm"
      >
        <div className="p-6">
          <h3 className="mb-2 text-lg font-bold text-slate-800 dark:text-white">
            ยืนยันการลบกะผลิต
          </h3>
          <p className="text-sm text-slate-500 dark:text-gray-400">
            คุณต้องการลบกะผลิต{" "}
            <span className="font-bold text-red-600">{deleteTarget?.name}</span>{" "}
            หรือไม่?
          </p>
          {deleteError && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
              {deleteError}
            </div>
          )}
          <div className="mt-6 flex space-x-3">
            <button
              onClick={() => setShowDeleteModal(false)}
              className={`${btn.base} ${btn.md} ${btn.secondary} w-full`}
            >
              ยกเลิก
            </button>
            <button
              onClick={handleDeleteConfirm}
              disabled={deleteLoading}
              className={`${btn.base} ${btn.md} ${btn.danger} w-full`}
            >
              {deleteLoading ? "กำลังลบ..." : "ลบ"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
