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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Settings, RotateCcw, Search, ChevronUp, ChevronDown, Cpu, Info, X } from "lucide-react";
import { usePermission } from "@/hooks/usePermission";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { Button } from "@/components/ui/button";
import { form } from "@/styles/inputForm";
import type { ApiResponse } from "@/types/auth";
import type {
  MachineTypeOption,
  MachineListItem,
  CreateMachineRequest,
  UpdateMachineRequest,
} from "@/types/machine";
import { toast } from "sonner";
import { validateMachineCode } from "@/lib/validationForm";
import { machineService } from "@/services/machineService";

const ITEMS_PER_PAGE = 8;

const EMPTY_FORM: CreateMachineRequest = {
  machineCode: "",
  machineName: "",
  machineType: "",
  description: "",
  isActive: true,
};

/** ตรวจสอบว่าชื่อเครื่องจักรซ้ำกับข้อมูลที่มีอยู่แล้วหรือไม่ */
function isDuplicateName(
  name: string,
  existingMachines: MachineListItem[],
  excludeId?: number,
): boolean {
  const normalised = name.trim().toLowerCase();
  if (!normalised) return false;
  return existingMachines.some(
    (m) =>
      m.id !== excludeId &&
      (m.machineName ?? "").trim().toLowerCase() === normalised,
  );
}

type MachineFilters = { code: string; type: string };
const EMPTY_MACHINE_FILTERS: MachineFilters = { code: "", type: "" };

function readUrlState(): { page: number; filters: MachineFilters } {
  if (typeof window === "undefined") {
    return { page: 1, filters: EMPTY_MACHINE_FILTERS };
  }
  const params = new URLSearchParams(window.location.search);
  const page = Math.max(1, parseInt(params.get("page") || "1", 10) || 1);
  return {
    page,
    filters: {
      code: params.get("code") || "",
      type: params.get("type") || "",
    },
  };
}

export default function MachinesContent() {
  const pathname = usePathname();
  const { canCreate, canEdit, canDelete } = usePermission("/master-data/machines");
  const [machineTypes, setMachineTypes] = useState<MachineTypeOption[]>([]);
  const [machineList, setMachineList] = useState<MachineListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(() => readUrlState().page);

  // Search
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<MachineFilters>(
    () => readUrlState().filters,
  );
  const [searchCode, setSearchCode] = useState(appliedFilters.code);
  const [searchType, setSearchType] = useState(appliedFilters.type);

  useEffect(() => {
    const params = new URLSearchParams();
    if (currentPage > 1) params.set("page", String(currentPage));
    if (appliedFilters.code) params.set("code", appliedFilters.code);
    if (appliedFilters.type) params.set("type", appliedFilters.type);
    const qs = params.toString();
    const newUrl = qs ? `${pathname}?${qs}` : pathname;
    const current = window.location.pathname + window.location.search;
    if (current !== newUrl) {
      window.history.replaceState(null, "", newUrl);
    }
  }, [currentPage, appliedFilters, pathname]);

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

  const fetchMachineTypes = useCallback(async () => {
    try {
      const res = await machineService.getTypes();
      if (res.data.success && res.data.data) {
        setMachineTypes(res.data.data);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchMachines();
    fetchMachineTypes();
  }, [fetchMachines, fetchMachineTypes]);

  // ---- Filter ----
  const filteredMachines = useMemo(() => {
    let result = machineList;
    if (appliedFilters.code) {
      const t = appliedFilters.code.toLowerCase();
      result = result.filter(
        (m) =>
          m.machineCode.toLowerCase().includes(t) ||
          (m.machineName ?? "").toLowerCase().includes(t),
      );
    }
    if (appliedFilters.type) {
      result = result.filter((m) => m.machineType === appliedFilters.type);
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
    // Validate machine code
    const codeErr = validateMachineCode(newMachine.machineCode);
    if (codeErr) { setCreateError(codeErr); return; }

    // Validate machine name (required)
    if (!newMachine.machineName.trim()) {
      setCreateError("กรุณากรอกชื่อเครื่องจักร");
      return;
    }

    // Validate machine type (required)
    if (!newMachine.machineType) {
      setCreateError("กรุณาเลือกประเภทเครื่องจักร");
      return;
    }

    // Check duplicate machine name
    if (isDuplicateName(newMachine.machineName, machineList)) {
      setCreateError(`ชื่อเครื่องจักร "${newMachine.machineName.trim()}" ซ้ำกับข้อมูลที่มีอยู่แล้ว`);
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
        toast.success("เพิ่มเครื่องจักรสำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      const msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการบันทึกข้อมูล";
      setCreateError(msg);
      toast.error(msg);
    } finally {
      setCreateLoading(false);
    }
  };

  // ---- Edit Handlers ----
  const handleEditClick = (machine: MachineListItem) => {
    setEditTarget(machine);
    setEditForm({
      machineCode: machine.machineCode,
      machineName: machine.machineName ?? "",
      machineType: machine.machineType ?? "",
      description: machine.description ?? "",
      isActive: machine.isActive,
    });
    setEditError("");
    setShowEditModal(true);
  };

  const handleEditSave = async () => {
    if (!editTarget) return;

    // Validate machine code
    const codeErr = validateMachineCode(editForm.machineCode ?? "");
    if (codeErr) { setEditError(codeErr); return; }

    // Validate machine name (required)
    if (!(editForm.machineName ?? "").trim()) {
      setEditError("กรุณากรอกชื่อเครื่องจักร");
      return;
    }

    // Validate machine type (required)
    if (!editForm.machineType) {
      setEditError("กรุณาเลือกประเภทเครื่องจักร");
      return;
    }

    // Check duplicate machine name (exclude current machine)
    if (isDuplicateName(editForm.machineName ?? "", machineList, editTarget.id)) {
      setEditError(`ชื่อเครื่องจักร "${(editForm.machineName ?? "").trim()}" ซ้ำกับข้อมูลที่มีอยู่แล้ว`);
      return;
    }

    try {
      setEditLoading(true);
      setEditError("");
      const res = await machineService.update(editTarget.id, editForm);
      if (res.data.success) {
        setShowEditModal(false);
        setEditTarget(null);
        fetchMachines();
        toast.success("แก้ไขข้อมูลเครื่องจักรสำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      const msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการแก้ไขข้อมูล";
      setEditError(msg);
      toast.error(msg);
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
      const res = await machineService.delete(deleteTarget.id);
      if (res.data.success) {
        setShowDeleteModal(false);
        setDeleteTarget(null);
        fetchMachines();
        toast.success("ลบเครื่องจักรสำเร็จ");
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
            <Cpu className="h-8 w-8" />
          </span>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-white/90">
            จัดการข้อมูลเครื่องจักร
          </h2>
        </div>
        {canCreate && (
          <button
            onClick={() => {
              setCreateError("");
              setNewMachine(EMPTY_FORM);
              setShowCreateModal(true);
            }}
            className="bg-brand-500 hover:bg-brand-600 flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-md transition active:scale-95"
          >
            <PlusIcon />
            <span>เพิ่มเครื่องจักร</span>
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
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">รหัส / ชื่อเครื่องจักร</Label>
                <Input
                  value={searchCode}
                  onChange={(e) => setSearchCode(e.target.value)}
                  type="text"
                  placeholder="ระบุรหัสหรือชื่อเครื่องจักร"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">ประเภทเครื่องจักร</Label>
                <Select
                  value={searchType || "__all__"}
                  onValueChange={(val) => setSearchType(val === "__all__" ? "" : val)}
                >
                  <SelectTrigger className="focus:border-brand-500 w-full cursor-pointer rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition dark:border-gray-700 dark:bg-gray-900 dark:text-white">
                    <SelectValue placeholder="ทั้งหมด" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">ทั้งหมด</SelectItem>
                    {machineTypes.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                <th className={`${dt.thCenter} w-16`}>ลำดับ</th>
                <th className={dt.th}>รหัสเครื่องจักร</th>
                <th className={dt.th}>ชื่อเครื่องจักร</th>
                <th className={dt.th}>ประเภท</th>
                <th className={`${dt.thCenter} w-28`}>สถานะ</th>
                <th className={`${dt.thCenter} w-24`}>จัดการ</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {loading ? (
                <TableLoader colSpan={6} />
              ) : paginatedMachines.length === 0 ? (
                <tr>
                  <td colSpan={6} className={dt.empty}>
                    ไม่พบข้อมูลเครื่องจักร
                  </td>
                </tr>
              ) : (
                paginatedMachines.map((machine, index) => (
                  <tr key={machine.id} className={dt.tr}>
                    <td className={dt.tdCenter}>
                      <span className="font-bold text-gray-400">
                        {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                      </span>
                    </td>
                    <td className={dt.td}>
                      <span className="font-bold text-blue-700 dark:text-blue-400">
                        {machine.machineCode}
                      </span>
                    </td>
                    <td className={dt.td}>{machine.machineName ?? "-"}</td>
                    <td className={dt.td}>{machine.machineType ?? "-"}</td>
                    <td className={dt.tdCenter}>
                      {machine.isActive ? (
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                          Active
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className={dt.td}>
                      <div className="flex justify-center space-x-2">
                        {canEdit && (
                          <button
                            onClick={() => handleEditClick(machine)}
                            className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-700 dark:bg-blue-900/30"
                            title="แก้ไขข้อมูลเครื่องจักร"
                          >
                            <PencilIcon />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDeleteClick(machine)}
                            className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90 dark:border-red-700 dark:bg-red-900/30"
                            title="ลบเครื่องจักร"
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
          totalCount={filteredMachines.length}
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
        className="max-w-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Settings className="h-5 w-5" />
            <h3 className="text-lg font-black tracking-tight uppercase">
              เพิ่มเครื่องจักรใหม่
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
            <Label className={form.label}>รหัสเครื่องจักร *</Label>
            <Input
              type="text"
              value={newMachine.machineCode}
              onChange={(e) => {
                const filtered = e.target.value.toUpperCase().replace(/[^A-Z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/? ]/g, "");
                setNewMachine({ ...newMachine, machineCode: filtered });
              }}
              placeholder="ตัวอย่าง : MC-VF-01"
              className={form.input}
              autoFocus
            />
            <div className="mt-1.5 flex items-start gap-1.5 text-blue-500 dark:text-blue-400">
              <Info className="h-4 w-4 mt-0.5 shrink-0" />
              <span className="text-[11px] font-medium leading-tight sm:text-xs">
                อนุญาตเฉพาะตัวอักษรภาษาอังกฤษพิมพ์ใหญ่ ตัวเลข และเครื่องหมายพิเศษ
                <br />
                <span className="font-normal opacity-90">(! @ # $ % ^ & * ( ) _ + - = [ ] {"{"} {"}"} ; &apos; : &quot; \ | , . &lt; &gt; / ?)</span>
              </span>
            </div>
          </div>

          <div className={form.field}>
            <Label className={form.label}>ชื่อเครื่องจักร *</Label>
            <Input
              type="text"
              value={newMachine.machineName}
              onChange={(e) => setNewMachine({ ...newMachine, machineName: e.target.value })}
              placeholder="ระบุชื่อเครื่องจักร"
              className={form.input}
            />
          </div>

          <div className={form.field}>
            <Label className={form.label}>ประเภทเครื่องจักร *</Label>
            <Select
              value={newMachine.machineType || "__none__"}
              onValueChange={(val) => setNewMachine({ ...newMachine, machineType: val === "__none__" ? "" : val })}
            >
              <SelectTrigger className={form.select}>
                <SelectValue placeholder="เลือกประเภท" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">เลือกประเภท</SelectItem>
                {machineTypes.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className={form.field}>
            <Label className={form.label}>รายละเอียด</Label>
            <Input
              type="text"
              value={newMachine.description}
              onChange={(e) => setNewMachine({ ...newMachine, description: e.target.value })}
              placeholder="ระบุรายละเอียด"
              className={form.input}
            />
          </div>

          <div className={form.field}>
            <Label className={form.label}>สถานะ</Label>
            <div
              onClick={() => setNewMachine({ ...newMachine, isActive: !newMachine.isActive })}
              className={`flex h-[42px] w-full cursor-pointer items-center justify-between rounded-xl border px-4 transition-all ${newMachine.isActive
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400"
                : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                }`}
            >
              <span className="text-sm font-bold">
                {newMachine.isActive ? "Active" : "Inactive"}
              </span>
              <div
                className={`relative h-6 w-11 rounded-full transition-colors ${newMachine.isActive ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
                  }`}
              >
                <span
                  className={`absolute top-1 left-1 h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${newMachine.isActive ? "translate-x-5" : "translate-x-0"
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
            disabled={createLoading || !newMachine.machineCode.trim() || !newMachine.machineName.trim() || !newMachine.machineType}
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
        className="max-w-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Settings className="h-5 w-5" />
            <h3 className="text-lg font-black tracking-tight uppercase">
              แก้ไขข้อมูลเครื่องจักร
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
            <Label className={form.label}>รหัสเครื่องจักร*</Label>
            <Input
              type="text"
              value={editForm.machineCode ?? ""}
              onChange={(e) => {
                const filtered = e.target.value.toUpperCase().replace(/[^A-Z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/? ]/g, "");
                setEditForm({ ...editForm, machineCode: filtered });
              }}
              placeholder="ระบุรหัสเครื่องจักร"
              className={form.input}
            />
            <div className="mt-1.5 flex items-start gap-1.5 text-blue-500 dark:text-blue-400">
              <Info className="h-4 w-4 mt-0.5 shrink-0" />
              <span className="text-[11px] font-medium leading-tight sm:text-xs">
                อนุญาตเฉพาะตัวอักษรภาษาอังกฤษพิมพ์ใหญ่ ตัวเลข และเครื่องหมายพิเศษ
                <br />
                <span className="font-normal opacity-90">(! @ # $ % ^ & * ( ) _ + - = [ ] {"{"} {"}"} ; &apos; : &quot; \ | , . &lt; &gt; / ?)</span>
              </span>
            </div>
          </div>

          <div className={form.field}>
            <Label className={form.label}>ชื่อเครื่องจักร*</Label>
            <Input
              type="text"
              value={editForm.machineName ?? ""}
              onChange={(e) => setEditForm({ ...editForm, machineName: e.target.value })}
              placeholder="ระบุชื่อเครื่องจักร"
              className={form.input}
            />
          </div>

          <div className={form.field}>
            <Label className={form.label}>ประเภทเครื่องจักร*</Label>
            <Select
              value={editForm.machineType || "__none__"}
              onValueChange={(val) => setEditForm({ ...editForm, machineType: val === "__none__" ? "" : val })}
            >
              <SelectTrigger className={form.select}>
                <SelectValue placeholder="เลือกประเภท" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">เลือกประเภท</SelectItem>
                {machineTypes.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className={form.field}>
            <Label className={form.label}>รายละเอียด</Label>
            <Input
              type="text"
              value={editForm.description ?? ""}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              placeholder="ระบุรายละเอียด"
              className={form.input}
            />
          </div>

          <div className={form.field}>
            <Label className={form.label}>สถานะ</Label>
            <div
              onClick={() => setEditForm({ ...editForm, isActive: !(editForm.isActive ?? true) })}
              className={`flex h-[42px] w-full cursor-pointer items-center justify-between rounded-xl border px-4 transition-all ${(editForm.isActive ?? true)
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400"
                : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                }`}
            >
              <span className="text-sm font-bold">
                {(editForm.isActive ?? true) ? "Active" : "Inactive"}
              </span>
              <div
                className={`relative h-6 w-11 rounded-full transition-colors ${(editForm.isActive ?? true) ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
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
            disabled={editLoading || !(editForm.machineCode ?? "").trim() || !(editForm.machineName ?? "").trim() || !editForm.machineType}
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
    </div>
  );
}
