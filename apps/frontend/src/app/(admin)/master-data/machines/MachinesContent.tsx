"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Modal } from "@/components/ui/modal";
import {
  PlusIcon,
  PencilIcon,
  TrashBinIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  CloseIcon,
} from "@/icons";
import { Settings, RotateCcw, Search } from "lucide-react";
import { machineService } from "@/services/machineService";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import type { ApiResponse } from "@/types/auth";
import type {
  MachineListItem,
  CreateMachineRequest,
  UpdateMachineRequest,
} from "@/types/machine";
import { useToast } from "@/hooks/useToast";
import { ToastContainer } from "@/components/ui/toast/ToastContainer";

const ITEMS_PER_PAGE = 8;

const MACHINE_TYPES = [
  "Vacuum Forming",
  "Cutting Machine",
  "Packaging",
];

const EMPTY_FORM: CreateMachineRequest = {
  machineCode: "",
  machineName: "",
  machineType: "",
  supportProduct: "",
  capacity: "",
  isActive: true,
};

export default function MachinesContent() {
  const { toasts, showToast, removeToast } = useToast();

  const [machineList, setMachineList] = useState<MachineListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  // Search
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchCode, setSearchCode] = useState("");
  const [searchType, setSearchType] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({ code: "", type: "" });

  // Create
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newMachine, setNewMachine] = useState<CreateMachineRequest>(EMPTY_FORM);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");

  // Edit
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTarget, setEditTarget] = useState<MachineListItem | null>(null);
  const [editForm, setEditForm] = useState<UpdateMachineRequest>({});
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MachineListItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // ---- Fetch ----
  const fetchMachines = useCallback(async () => {
    try {
      setLoading(true);
      const res = await machineService.getAll();
      if (res.data.success && res.data.data) {
        setMachineList(res.data.data);
      }
    } catch {
      // ignore — backend not yet implemented
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMachines();
  }, [fetchMachines]);

  // ---- Filter ----
  const filteredMachines = useMemo(() => {
    let result = machineList;
    if (appliedFilters.code) {
      const t = appliedFilters.code.toLowerCase();
      result = result.filter((m) =>
        m.machineCode.toLowerCase().includes(t),
      );
    }
    if (appliedFilters.type) {
      const t = appliedFilters.type.toLowerCase();
      result = result.filter((m) =>
        (m.machineType ?? "").toLowerCase().includes(t),
      );
    }
    return result;
  }, [machineList, appliedFilters]);

  const totalPages = Math.max(1, Math.ceil(filteredMachines.length / ITEMS_PER_PAGE));
  const paginatedMachines = filteredMachines.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  // ---- Search Handlers ----
  const handleSearch = () => {
    setAppliedFilters({ code: searchCode, type: searchType });
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setSearchCode("");
    setSearchType("");
    setAppliedFilters({ code: "", type: "" });
    setCurrentPage(1);
  };

  // ---- Create Handler ----
  const handleCreate = async () => {
    if (!newMachine.machineCode.trim()) {
      setCreateError("กรุณากรอกรหัสเครื่องจักร");
      return;
    }
    try {
      setCreateLoading(true);
      setCreateError("");
      const res = await machineService.create(newMachine);
      if (res.data.success) {
        setShowCreateModal(false);
        setNewMachine(EMPTY_FORM);
        fetchMachines();
        showToast("success", "เพิ่มเครื่องจักรสำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      const msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการบันทึกข้อมูล";
      setCreateError(msg);
      showToast("error", msg);
    } finally {
      setCreateLoading(false);
    }
  };

  // ---- Edit Handlers ----
  const handleEditClick = (machine: MachineListItem) => {
    setEditTarget(machine);
    setEditForm({
      machineName: machine.machineName ?? "",
      machineType: machine.machineType ?? "",
      supportProduct: machine.supportProduct ?? "",
      capacity: machine.capacity ?? "",
      isActive: machine.isActive,
    });
    setEditError("");
    setShowEditModal(true);
  };

  const handleEditSave = async () => {
    if (!editTarget) return;
    try {
      setEditLoading(true);
      setEditError("");
      const res = await machineService.update(editTarget.machineCode, editForm);
      if (res.data.success) {
        setShowEditModal(false);
        setEditTarget(null);
        fetchMachines();
        showToast("success", "แก้ไขข้อมูลเครื่องจักรสำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      const msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการแก้ไขข้อมูล";
      setEditError(msg);
      showToast("error", msg);
    } finally {
      setEditLoading(false);
    }
  };

  // ---- Delete Handlers ----
  const handleDeleteClick = (machine: MachineListItem) => {
    setDeleteTarget(machine);
    setDeleteError("");
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteLoading(true);
      setDeleteError("");
      const res = await machineService.delete(deleteTarget.machineCode);
      if (res.data.success) {
        setShowDeleteModal(false);
        setDeleteTarget(null);
        fetchMachines();
        showToast("success", "ลบเครื่องจักรสำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      const msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการลบ";
      setDeleteError(msg);
      showToast("error", msg);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-4 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
        <div className="flex items-center space-x-2">
          <span className="text-brand-500">
            <Settings className="h-6 w-6" />
          </span>
          <h1 className="text-xl font-semibold text-slate-700 dark:text-white/90">
            จัดการข้อมูลเครื่องจักร (Master Machines)
          </h1>
        </div>
        <button
          onClick={() => {
            setCreateError("");
            setNewMachine(EMPTY_FORM);
            setShowCreateModal(true);
          }}
          className={`${btn.base} ${btn.md} ${btn.primary} uppercase`}
        >
          <PlusIcon />
          <span>เพิ่มเครื่องจักร</span>
        </button>
      </div>

      {/* Main Content */}
      <div className={dt.wrapper}>
        {/* Search Bar */}
        <div
          onClick={() => setIsSearchExpanded(!isSearchExpanded)}
          className={dt.searchBar}
        >
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
            <svg
              className="h-4 w-4 text-brand-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <span className="text-sm font-bold tracking-tight uppercase">
              Search Machines
            </span>
          </div>
          <ChevronDownIcon
            className={`h-4 w-4 text-gray-500 transition-transform ${isSearchExpanded ? "rotate-180" : ""}`}
          />
        </div>

        {/* Search Form */}
        {isSearchExpanded && (
          <div className={dt.searchForm}>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className={form.field}>
                <label className={form.label}>รหัสเครื่องจักร</label>
                <input
                  className={form.input}
                  value={searchCode}
                  onChange={(e) => setSearchCode(e.target.value)}
                  placeholder="ระบุรหัสเครื่องจักร"
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
              </div>
              <div className={form.field}>
                <label className={form.label}>ประเภทเครื่องจักร</label>
                <select
                  className={form.select}
                  value={searchType}
                  onChange={(e) => setSearchType(e.target.value)}
                >
                  <option value="">ทั้งหมด</option>
                  {MACHINE_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-2">
              <button
                type="button"
                onClick={handleClearSearch}
                className={`${btn.base} ${btn.md} ${btn.secondary}`}
              >
                <RotateCcw className="h-4 w-4" />
                <span>ล้างค่า</span>
              </button>
              <button
                type="button"
                onClick={handleSearch}
                className={`${btn.base} ${btn.md} ${btn.primary}`}
              >
                <Search className="h-4 w-4" />
                <span>ค้นหา</span>
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className={dt.scrollArea}>
          <table className={dt.table}>
            <thead className={dt.thead}>
              <tr>
                <th className={`${dt.thCenter} w-16`}>#</th>
                <th className={dt.th}>รหัสเครื่องจักร</th>
                <th className={dt.th}>ชื่อเครื่องจักร</th>
                <th className={`${dt.th} hidden md:table-cell`}>ประเภท</th>
                <th className={`${dt.th} hidden lg:table-cell`}>รหัสสินค้าที่รองรับ</th>
                <th className={`${dt.th} hidden lg:table-cell`}>กำลังผลิต</th>
                <th className={`${dt.thCenter} w-28`}>สถานะ</th>
                <th className={`${dt.thCenter} w-24`}>จัดการ</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {loading ? (
                <tr>
                  <td colSpan={8} className={dt.empty}>
                    Loading...
                  </td>
                </tr>
              ) : paginatedMachines.length === 0 ? (
                <tr>
                  <td colSpan={8} className={dt.empty}>
                    ไม่พบข้อมูลเครื่องจักร
                  </td>
                </tr>
              ) : (
                paginatedMachines.map((machine, index) => (
                  <tr key={machine.machineCode} className={dt.tr}>
                    <td className={dt.tdCenter}>
                      <span className="font-bold text-gray-400">
                        #{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                      </span>
                    </td>
                    <td className={dt.td}>
                      <span className="font-bold text-blue-700 dark:text-blue-400">
                        {machine.machineCode}
                      </span>
                    </td>
                    <td className={dt.td}>{machine.machineName ?? "-"}</td>
                    <td className={`${dt.tdMuted} hidden md:table-cell`}>
                      {machine.machineType ?? "-"}
                    </td>
                    <td className={`${dt.tdMuted} hidden lg:table-cell`}>
                      {machine.supportProduct ?? "-"}
                    </td>
                    <td className={`${dt.tdMuted} hidden lg:table-cell`}>
                      {machine.capacity ?? "-"}
                    </td>
                    <td className={dt.tdCenter}>
                      {machine.isActive ? (
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                          Active
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          In Active
                        </span>
                      )}
                    </td>
                    <td className={dt.td}>
                      <div className="flex justify-center space-x-2">
                        <button
                          onClick={() => handleEditClick(machine)}
                          className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-700 dark:bg-blue-900/30"
                          title="แก้ไขข้อมูลเครื่องจักร"
                        >
                          <PencilIcon />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(machine)}
                          className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90 dark:border-red-700 dark:bg-red-900/30"
                          title="ลบเครื่องจักร"
                        >
                          <TrashBinIcon />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredMachines.length > 0 && (
          <div className={dt.footer}>
            <div className={dt.footerText}>
              Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
              {Math.min(currentPage * ITEMS_PER_PAGE, filteredMachines.length)}{" "}
              of {filteredMachines.length} entries
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className={dt.navBtn}
              >
                <ChevronLeftIcon />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={currentPage === page ? dt.pageBtnActive : dt.pageBtn}
                >
                  {page}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className={`${dt.navBtn} rotate-180`}
              >
                <ChevronLeftIcon />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Create Modal ── */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        showCloseButton={false}
        className="max-w-lg"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Settings className="h-5 w-5" />
            <h3 className="text-lg font-black tracking-tight uppercase">
              เพิ่มเครื่องจักรใหม่ (Add Machine)
            </h3>
          </div>
          <button
            onClick={() => setShowCreateModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/20"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-8">
          <div className={form.field}>
            <label className={form.label}>รหัสเครื่องจักร (Machine Code)*</label>
            <input
              type="text"
              value={newMachine.machineCode}
              onChange={(e) => setNewMachine({ ...newMachine, machineCode: e.target.value })}
              placeholder="ตัวอย่าง: MC-VF-01"
              className={form.input}
              autoFocus
            />
          </div>

          <div className={form.field}>
            <label className={form.label}>ชื่อเครื่องจักร</label>
            <input
              type="text"
              value={newMachine.machineName}
              onChange={(e) => setNewMachine({ ...newMachine, machineName: e.target.value })}
              placeholder="ระบุชื่อเครื่องจักร"
              className={form.input}
            />
          </div>

          <div className={form.field}>
            <label className={form.label}>ประเภทเครื่องจักร</label>
            <select
              className={form.select}
              value={newMachine.machineType}
              onChange={(e) => setNewMachine({ ...newMachine, machineType: e.target.value })}
            >
              <option value="">เลือกประเภท...</option>
              {MACHINE_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className={form.field}>
              <label className={form.label}>รหัสสินค้าที่รองรับ</label>
              <input
                type="text"
                value={newMachine.supportProduct}
                onChange={(e) => setNewMachine({ ...newMachine, supportProduct: e.target.value })}
                placeholder="เช่น PL17, PL18"
                className={form.input}
              />
            </div>
            <div className={form.field}>
              <label className={form.label}>กำลังผลิต / วัน</label>
              <input
                type="text"
                value={newMachine.capacity}
                onChange={(e) => setNewMachine({ ...newMachine, capacity: e.target.value })}
                placeholder="เช่น 8,500 Frms/Day"
                className={form.input}
              />
            </div>
          </div>

          <div className={form.field}>
            <label className={form.label}>สถานะ</label>
            <div
              onClick={() => setNewMachine({ ...newMachine, isActive: !newMachine.isActive })}
              className={`flex h-[42px] w-full cursor-pointer items-center justify-between rounded-xl border px-4 transition-all ${
                newMachine.isActive
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-slate-50 text-slate-500"
              }`}
            >
              <span className="text-sm font-bold">
                {newMachine.isActive ? "Active" : "In Active"}
              </span>
              <div
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  newMachine.isActive ? "bg-emerald-500" : "bg-slate-300"
                }`}
              >
                <span
                  className={`absolute top-1 left-1 h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                    newMachine.isActive ? "translate-x-5" : "translate-x-0"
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
            className="flex-1 py-3.5 text-xs font-black tracking-widest text-slate-400 uppercase transition-all hover:text-slate-600"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleCreate}
            disabled={createLoading || !newMachine.machineCode.trim()}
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
        className="max-w-lg"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Settings className="h-5 w-5" />
            <h3 className="text-lg font-black tracking-tight uppercase">
              แก้ไขข้อมูลเครื่องจักร (Edit Machine)
            </h3>
          </div>
          <button
            onClick={() => setShowEditModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/20"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-8">
          {/* MachineCode — read-only */}
          <div className={form.field}>
            <label className={form.label}>รหัสเครื่องจักร</label>
            <input
              type="text"
              value={editTarget?.machineCode ?? ""}
              disabled
              className={`${form.input} cursor-not-allowed opacity-60`}
            />
          </div>

          <div className={form.field}>
            <label className={form.label}>ชื่อเครื่องจักร</label>
            <input
              type="text"
              value={editForm.machineName ?? ""}
              onChange={(e) => setEditForm({ ...editForm, machineName: e.target.value })}
              placeholder="ระบุชื่อเครื่องจักร"
              className={form.input}
              autoFocus
            />
          </div>

          <div className={form.field}>
            <label className={form.label}>ประเภทเครื่องจักร</label>
            <select
              className={form.select}
              value={editForm.machineType ?? ""}
              onChange={(e) => setEditForm({ ...editForm, machineType: e.target.value })}
            >
              <option value="">เลือกประเภท...</option>
              {MACHINE_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className={form.field}>
              <label className={form.label}>รหัสสินค้าที่รองรับ</label>
              <input
                type="text"
                value={editForm.supportProduct ?? ""}
                onChange={(e) => setEditForm({ ...editForm, supportProduct: e.target.value })}
                placeholder="เช่น PL17, PL18"
                className={form.input}
              />
            </div>
            <div className={form.field}>
              <label className={form.label}>กำลังผลิต / วัน</label>
              <input
                type="text"
                value={editForm.capacity ?? ""}
                onChange={(e) => setEditForm({ ...editForm, capacity: e.target.value })}
                placeholder="เช่น 8,500 Frms/Day"
                className={form.input}
              />
            </div>
          </div>

          <div className={form.field}>
            <label className={form.label}>สถานะ</label>
            <div
              onClick={() => setEditForm({ ...editForm, isActive: !(editForm.isActive ?? true) })}
              className={`flex h-[42px] w-full cursor-pointer items-center justify-between rounded-xl border px-4 transition-all ${
                (editForm.isActive ?? true)
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-slate-50 text-slate-500"
              }`}
            >
              <span className="text-sm font-bold">
                {(editForm.isActive ?? true) ? "Active" : "In Active"}
              </span>
              <div
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  (editForm.isActive ?? true) ? "bg-emerald-500" : "bg-slate-300"
                }`}
              >
                <span
                  className={`absolute top-1 left-1 h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                    (editForm.isActive ?? true) ? "translate-x-5" : "translate-x-0"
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
            className="flex-1 py-3.5 text-xs font-black tracking-widest text-slate-400 uppercase transition-all hover:text-slate-600"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleEditSave}
            disabled={editLoading}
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
        className="max-w-sm"
      >
        <div className="p-6">
          <h3 className="mb-2 text-lg font-bold text-slate-800 dark:text-white">
            ยืนยันการลบเครื่องจักร
          </h3>
          <p className="text-sm text-slate-500 dark:text-gray-400">
            คุณต้องการลบข้อมูลเครื่องจักร{" "}
            <span className="font-bold text-red-600">
              {deleteTarget?.machineCode}
            </span>{" "}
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

      {/* ── Toast Notifications ── */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
