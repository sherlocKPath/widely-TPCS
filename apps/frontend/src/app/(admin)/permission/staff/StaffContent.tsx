"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { usePathname } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import {
  PlusIcon,
  PencilIcon,
  TrashBinIcon,
  ChevronDownIcon,
  CloseIcon,
  UserIcon,
  GroupIcon,
} from "@/icons";
import Pagination from "@/components/ui/pagination/Pagination";
import TableLoader from "@/components/ui/TableLoader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { staffService } from "@/services/staffService";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import type { ApiResponse } from "@/types/auth";
import type {
  StaffListItem,
  CreateStaffRequest,
  UpdateStaffRequest,
} from "@/types/staff";
import { RotateCcw, Search, ChevronDown, X, Users, Plus, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { usePermission } from "@/hooks/usePermission";
import { validateStaffName } from "@/lib/validationForm";

const ITEMS_PER_PAGE = 8;

const EMPTY_FORM: CreateStaffRequest = {
  staffName: "",
  isActive: true,
};

type StaffFilters = { name: string; status: string };
const EMPTY_FILTERS: StaffFilters = { name: "", status: "" };

function readUrlState(): { page: number; filters: StaffFilters } {
  if (typeof window === "undefined") {
    return { page: 1, filters: EMPTY_FILTERS };
  }
  const params = new URLSearchParams(window.location.search);
  const page = Math.max(1, parseInt(params.get("page") || "1", 10) || 1);
  return {
    page,
    filters: {
      name: params.get("name") || "",
      status: params.get("status") || "",
    },
  };
}

export default function StaffContent() {
  const pathname = usePathname();
  const { canCreate, canEdit, canDelete } = usePermission("/permission/staff");
  const [staffList, setStaffList] = useState<StaffListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(() => readUrlState().page);

  // Search
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<StaffFilters>(
    () => readUrlState().filters,
  );
  const [searchName, setSearchName] = useState(appliedFilters.name);
  const [searchStatus, setSearchStatus] = useState(appliedFilters.status);

  useEffect(() => {
    const params = new URLSearchParams();
    if (currentPage > 1) params.set("page", String(currentPage));
    if (appliedFilters.name) params.set("name", appliedFilters.name);
    if (appliedFilters.status) params.set("status", appliedFilters.status);
    const qs = params.toString();
    const newUrl = qs ? `${pathname}?${qs}` : pathname;
    const current = window.location.pathname + window.location.search;
    if (current !== newUrl) {
      window.history.replaceState(null, "", newUrl);
    }
  }, [currentPage, appliedFilters, pathname]);

  // Create
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newStaff, setNewStaff] = useState<CreateStaffRequest>(EMPTY_FORM);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");

  // Edit
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTarget, setEditTarget] = useState<StaffListItem | null>(null);
  const [editForm, setEditForm] = useState<UpdateStaffRequest>({});
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<StaffListItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // ---- Fetch ----
  const fetchStaff = useCallback(async () => {
    try {
      setLoading(true);
      const res = await staffService.getAll();
      if (res.data.success && res.data.data) {
        setStaffList(res.data.data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  // ---- Filter ----
  const filteredStaff = useMemo(() => {
    let result = staffList;
    if (appliedFilters.name) {
      const t = appliedFilters.name.toLowerCase();
      result = result.filter((s) =>
        s.staffName.toLowerCase().includes(t),
      );
    }
    if (appliedFilters.status) {
      const isActive = appliedFilters.status === "active";
      result = result.filter((s) => s.isActive === isActive);
    }
    return result;
  }, [staffList, appliedFilters]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredStaff.length / ITEMS_PER_PAGE),
  );
  const paginatedStaff = filteredStaff.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  // ---- Search Handlers ----
  const handleSearch = () => {
    setAppliedFilters({ name: searchName, status: searchStatus });
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setSearchName("");
    setSearchStatus("");
    setAppliedFilters({ name: "", status: "" });
    setCurrentPage(1);
  };

  // ---- Create Handler ----
  const handleCreate = async () => {
    const nameErr = validateStaffName(newStaff.staffName);
    if (nameErr) {
      setCreateError(nameErr);
      return;
    }
    try {
      setCreateLoading(true);
      setCreateError("");
      const res = await staffService.create(newStaff);
      if (res.data.success) {
        setShowCreateModal(false);
        setNewStaff(EMPTY_FORM);
        fetchStaff();
        toast.success("เพิ่มพนักงานสำเร็จ");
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
  const handleEditClick = (staff: StaffListItem) => {
    setEditTarget(staff);
    setEditForm({ staffName: staff.staffName, isActive: staff.isActive });
    setEditError("");
    setShowEditModal(true);
  };

  const handleEditSave = async () => {
    if (!editTarget) return;
    const nameErr = validateStaffName(editForm.staffName ?? "");
    if (nameErr) {
      setEditError(nameErr);
      return;
    }
    try {
      setEditLoading(true);
      setEditError("");
      const res = await staffService.update(editTarget.id, editForm);
      if (res.data.success) {
        setShowEditModal(false);
        setEditTarget(null);
        fetchStaff();
        toast.success("แก้ไขข้อมูลพนักงานสำเร็จ");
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
  const handleDeleteClick = (staff: StaffListItem) => {
    setDeleteTarget(staff);
    setDeleteError("");
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteLoading(true);
      setDeleteError("");
      const res = await staffService.delete(deleteTarget.id);
      if (res.data.success) {
        setShowDeleteModal(false);
        setDeleteTarget(null);
        fetchStaff();
        toast.success("ลบพนักงานสำเร็จ");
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
            <Users />
          </span>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-white/90">
            จัดการข้อมูลพนักงาน
          </h2>
        </div>
        {canCreate && (
          <button
            onClick={() => {
              setCreateError("");
              setNewStaff(EMPTY_FORM);
              setShowCreateModal(true);
            }}
            className="bg-brand-500 hover:bg-brand-600 flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-md transition active:scale-95"
          >
            <Plus className="h-4 w-4" />
            <span>เพิ่มพนักงาน</span>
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
            <div className="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2">
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">ชื่อพนักงาน</Label>
                <Input
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  placeholder="ระบุชื่อพนักงาน"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">สถานะ</Label>
                <Select
                  value={searchStatus || "__all__"}
                  onValueChange={(val) => setSearchStatus(val === "__all__" ? "" : val)}
                >
                  <SelectTrigger className="focus:border-brand-500 w-full cursor-pointer rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition dark:border-gray-700 dark:bg-gray-900 dark:text-white">
                    <SelectValue placeholder="ทั้งหมด" />
                  </SelectTrigger>
                  <SelectContent position="popper" side="bottom">
                    <SelectItem value="__all__">ทั้งหมด</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">In-Active</SelectItem>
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
              <Button
                type="button"
                onClick={handleSearch}
              >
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
                <th className={dt.th}>ชื่อพนักงาน</th>
                <th className={`${dt.th} hidden lg:table-cell`}>
                  วันที่เพิ่มข้อมูล
                </th>
                <th className={`${dt.thCenter} w-28`}>สถานะ</th>
                <th className={`${dt.thCenter} w-24`}>จัดการ</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {loading ? (
                <TableLoader colSpan={5} />
              ) : paginatedStaff.length === 0 ? (
                <tr>
                  <td colSpan={5} className={dt.empty}>
                    ไม่พบข้อมูลพนักงาน
                  </td>
                </tr>
              ) : (
                paginatedStaff.map((staff, index) => (
                  <tr key={staff.id} className={dt.tr}>
                    <td className={dt.tdCenter}>
                      <span className="font-bold text-gray-400">
                        {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                      </span>
                    </td>
                    <td className={dt.td}>{staff.staffName}</td>
                    <td className={`${dt.tdMuted} hidden lg:table-cell`}>
                      {staff.createdAt
                        ? new Date(staff.createdAt).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })
                        : "-"}
                    </td>
                    <td className={dt.tdCenter}>
                      {staff.isActive ? (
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
                        {canEdit && (
                          <button
                            onClick={() => handleEditClick(staff)}
                            className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-700 dark:bg-blue-900/30"
                            title="แก้ไขข้อมูลพนักงาน"
                          >
                            <PencilIcon />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDeleteClick(staff)}
                            className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90 dark:border-red-700 dark:bg-red-900/30"
                            title="ลบพนักงาน"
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
          totalCount={filteredStaff.length}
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
        className="max-w-md"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Users />
            <h3 className="text-lg font-black tracking-tight uppercase">
              เพิ่มพนักงานใหม่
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
            <Label className={form.label}>ชื่อพนักงาน *</Label>
            <Input
              type="text"
              value={newStaff.staffName}
              onChange={(e) => {
                const filtered = e.target.value.replace(/[^a-zA-Zก-๙\s]/g, "");
                setNewStaff({ ...newStaff, staffName: filtered });
              }}
              placeholder="ระบุชื่อพนักงาน"
              className={form.input}
              autoFocus
            />
          </div>

          <div className={form.field}>
            <Label className={form.label}>สถานะ</Label>
            <div
              onClick={() =>
                setNewStaff({ ...newStaff, isActive: !newStaff.isActive })
              }
              className={`flex h-[42px] w-full cursor-pointer items-center justify-between rounded-xl border px-4 transition-all ${newStaff.isActive
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400"
                : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                }`}
            >
              <span className="text-sm font-bold">
                {newStaff.isActive ? "Active" : "Inactive"}
              </span>
              <div
                className={`relative h-6 w-11 rounded-full transition-colors ${newStaff.isActive ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
                  }`}
              >
                <span
                  className={`absolute top-1 left-1 h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${newStaff.isActive ? "translate-x-5" : "translate-x-0"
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
            disabled={createLoading || !newStaff.staffName.trim()}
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
        className="max-w-md"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Users />
            <h3 className="text-lg font-black tracking-tight uppercase">
              แก้ไขข้อมูลพนักงาน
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
            <Label className={form.label}>ชื่อพนักงาน*</Label>
            <Input
              type="text"
              value={editForm.staffName ?? ""}
              onChange={(e) => {
                const filtered = e.target.value.replace(/[^a-zA-Zก-๙\s]/g, "");
                setEditForm({ ...editForm, staffName: filtered });
              }}
              placeholder="ระบุชื่อพนักงาน"
              className={form.input}
              autoFocus
            />
          </div>

          <div className={form.field}>
            <Label className={form.label}>สถานะ</Label>
            <div
              onClick={() =>
                setEditForm({ ...editForm, isActive: !(editForm.isActive ?? true) })
              }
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
            disabled={editLoading || !editForm.staffName?.trim()}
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
            ยืนยันการลบพนักงาน
          </h3>
          <p className="text-sm text-slate-500 dark:text-gray-400">
            คุณต้องการลบข้อมูลพนักงาน{" "}
            <span className="font-bold text-red-600">
              {deleteTarget?.staffName}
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
