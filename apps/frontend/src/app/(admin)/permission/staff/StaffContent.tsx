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
  UserIcon,
  GroupIcon,
} from "@/icons";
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
import { RotateCcw, Search } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { ToastContainer } from "@/components/ui/toast/ToastContainer";

const ITEMS_PER_PAGE = 8;

const EMPTY_FORM: CreateStaffRequest = {
  staffName: "",
  isActive: true,
};

export default function StaffContent() {
  const { toasts, showToast, removeToast } = useToast();

  const [staffList, setStaffList] = useState<StaffListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  // Search
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchName, setSearchName] = useState("");
  const [searchStatus, setSearchStatus] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({
    name: "",
    status: "",
  });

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
    if (!newStaff.staffName.trim()) {
      setCreateError("กรุณากรอกชื่อพนักงาน");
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
        showToast("success", "เพิ่มพนักงานสำเร็จ");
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
  const handleEditClick = (staff: StaffListItem) => {
    setEditTarget(staff);
    setEditForm({ staffName: staff.staffName, isActive: staff.isActive });
    setEditError("");
    setShowEditModal(true);
  };

  const handleEditSave = async () => {
    if (!editTarget || !editForm.staffName?.trim()) {
      setEditError("กรุณากรอกชื่อพนักงาน");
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
        showToast("success", "แก้ไขข้อมูลพนักงานสำเร็จ");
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
        showToast("success", "ลบพนักงานสำเร็จ");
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
          <span className="text-[#004a99]">
            <GroupIcon />
          </span>
          <h1 className="text-xl font-semibold text-slate-700 dark:text-white/90">
            จัดการพนักงาน (Staff Management)
          </h1>
        </div>
        <button
          onClick={() => {
            setCreateError("");
            setNewStaff(EMPTY_FORM);
            setShowCreateModal(true);
          }}
          className={`${btn.base} ${btn.md} ${btn.primary} uppercase`}
        >
          <PlusIcon />
          <span>Add Staff</span>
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
              className="h-4 w-4 text-[#004a99]"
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
              Search Staff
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
                <label className={form.label}>ชื่อพนักงาน</label>
                <input
                  className={form.input}
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  placeholder="ระบุชื่อพนักงาน"
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
              </div>
              <div className={form.field}>
                <label className={form.label}>สถานะ</label>
                <select
                  className={form.select}
                  value={searchStatus}
                  onChange={(e) => setSearchStatus(e.target.value)}
                >
                  <option value="">ทั้งหมด</option>
                  <option value="active">ปฏิบัติงาน</option>
                  <option value="inactive">พ้นสภาพ</option>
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
                <tr>
                  <td colSpan={4} className={dt.empty}>
                    Loading...
                  </td>
                </tr>
              ) : paginatedStaff.length === 0 ? (
                <tr>
                  <td colSpan={4} className={dt.empty}>
                    ไม่พบข้อมูลพนักงาน
                  </td>
                </tr>
              ) : (
                paginatedStaff.map((staff) => (
                  <tr key={staff.id} className={dt.tr}>
                    <td className={dt.td}>{staff.staffName}</td>
                    <td className={`${dt.tdMuted} hidden lg:table-cell`}>
                      {staff.createdAt
                        ? new Date(staff.createdAt).toLocaleDateString(
                            "th-TH",
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            },
                          )
                        : "-"}
                    </td>
                    <td className={dt.tdCenter}>
                      {staff.isActive ? (
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                          ปฏิบัติงาน
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          พ้นสภาพ
                        </span>
                      )}
                    </td>
                    <td className={dt.td}>
                      <div className="flex justify-center space-x-2">
                        <button
                          onClick={() => handleEditClick(staff)}
                          className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-700 dark:bg-blue-900/30"
                          title="แก้ไขข้อมูลพนักงาน"
                        >
                          <PencilIcon />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(staff)}
                          className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90 dark:border-red-700 dark:bg-red-900/30"
                          title="ลบพนักงาน"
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
        {filteredStaff.length > 0 && (
          <div className={dt.footer}>
            <div className={dt.footerText}>
              Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
              {Math.min(
                currentPage * ITEMS_PER_PAGE,
                filteredStaff.length,
              )}{" "}
              of {filteredStaff.length} entries
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className={dt.navBtn}
              >
                <ChevronLeftIcon />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={
                      currentPage === page ? dt.pageBtnActive : dt.pageBtn
                    }
                  >
                    {page}
                  </button>
                ),
              )}
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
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
        className="max-w-md"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-[#004a99] p-6 text-white">
          <div className="flex items-center space-x-3">
            <UserIcon />
            <h3 className="text-lg font-black tracking-tight uppercase">
              เพิ่มพนักงานใหม่ (Add Staff)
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
            <label className={form.label}>ชื่อพนักงาน*</label>
            <input
              type="text"
              value={newStaff.staffName}
              onChange={(e) =>
                setNewStaff({ ...newStaff, staffName: e.target.value })
              }
              placeholder="ระบุชื่อพนักงาน"
              className={form.input}
              autoFocus
            />
          </div>

          <div className={form.field}>
            <label className={form.label}>สถานะ</label>
            <div
              onClick={() =>
                setNewStaff({ ...newStaff, isActive: !newStaff.isActive })
              }
              className={`flex h-[42px] w-full cursor-pointer items-center justify-between rounded-xl border px-4 transition-all ${
                newStaff.isActive
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-slate-50 text-slate-500"
              }`}
            >
              <span className="text-sm font-bold">
                {newStaff.isActive ? "ปฏิบัติงาน" : "พ้นสภาพ"}
              </span>
              <div
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  newStaff.isActive ? "bg-emerald-500" : "bg-slate-300"
                }`}
              >
                <span
                  className={`absolute top-1 left-1 h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                    newStaff.isActive ? "translate-x-5" : "translate-x-0"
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
        className="max-w-md"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-[#004a99] p-6 text-white">
          <div className="flex items-center space-x-3">
            <UserIcon />
            <h3 className="text-lg font-black tracking-tight uppercase">
              แก้ไขข้อมูลพนักงาน (Edit Staff)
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
          <div className={form.field}>
            <label className={form.label}>ชื่อพนักงาน*</label>
            <input
              type="text"
              value={editForm.staffName ?? ""}
              onChange={(e) =>
                setEditForm({ ...editForm, staffName: e.target.value })
              }
              placeholder="ระบุชื่อพนักงาน"
              className={form.input}
              autoFocus
            />
          </div>

          <div className={form.field}>
            <label className={form.label}>สถานะ</label>
            <div
              onClick={() =>
                setEditForm({ ...editForm, isActive: !(editForm.isActive ?? true) })
              }
              className={`flex h-[42px] w-full cursor-pointer items-center justify-between rounded-xl border px-4 transition-all ${
                (editForm.isActive ?? true)
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-slate-50 text-slate-500"
              }`}
            >
              <span className="text-sm font-bold">
                {(editForm.isActive ?? true) ? "ปฏิบัติงาน" : "พ้นสภาพ"}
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

      {/* ── Toast Notifications ── */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
