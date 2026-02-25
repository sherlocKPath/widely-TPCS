"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import {
  LockIcon,
  PlusIcon,
  PencilIcon,
  TrashBinIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
} from "@/icons";
import { toast } from "sonner";
import { roleService } from "@/services/roleService";
import type { ApiResponse } from "@/types/auth";
import type { RoleListItem, CreateRoleRequest } from "@/types/role";

export default function RolesContent() {
  const router = useRouter();
  const [roles, setRoles] = useState<RoleListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchInput, setSearchInput] = useState("");

  // Add modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newRole, setNewRole] = useState<CreateRoleRequest>({
    code: "",
    description: "",
  });
  const [addLoading, setAddLoading] = useState(false);

  // Delete modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RoleListItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const fetchRoles = useCallback(async (search?: string) => {
    try {
      setLoading(true);
      const res = await roleService.getAll(search);
      if (res.data.success && res.data.data) {
        setRoles(res.data.data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  const handleSearch = () => {
    setSearchTerm(searchInput);
    fetchRoles(searchInput);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setSearchTerm("");
    fetchRoles();
  };

  const filteredRoles = useMemo(() => {
    if (!searchTerm) return roles;
    const term = searchTerm.toLowerCase();
    return roles.filter(
      (r) =>
        r.code.toLowerCase().includes(term) ||
        (r.description && r.description.toLowerCase().includes(term))
    );
  }, [roles, searchTerm]);

  const handleAddRole = async () => {
    if (!newRole.code.trim()) return;
    try {
      setAddLoading(true);
      const res = await roleService.create(newRole);
      if (res.data.success) {
        setShowAddModal(false);
        setNewRole({ code: "", description: "" });
        fetchRoles(searchTerm || undefined);
        toast.success("เพิ่ม Role สำเร็จ");
      }
    } catch {
      // ignore
    } finally {
      setAddLoading(false);
    }
  };

  const handleDeleteClick = (role: RoleListItem) => {
    setDeleteTarget(role);
    setDeleteError("");
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteLoading(true);
      setDeleteError("");
      const res = await roleService.delete(deleteTarget.code);
      if (res.data.success) {
        setShowDeleteModal(false);
        setDeleteTarget(null);
        fetchRoles(searchTerm || undefined);
        toast.success("ลบ Role สำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      setDeleteError(
        axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการลบ"
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="p-4 md:p-6 ">
      {/* Header */}
      <div className="mb-4 flex flex-col items-center justify-between gap-4 md:flex-row">
        <div className="flex items-center space-x-2">
          <span className="text-slate-500">
            <LockIcon />
          </span>
          <h1 className="text-xl font-semibold text-slate-700 dark:text-white/90">
            จัดการบทบาท (Roles Management)
          </h1>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-2 rounded-lg border-b-4 border-blue-900 bg-brand-500 px-5 py-2.5 text-sm font-medium uppercase text-white shadow-md transition-all hover:bg-brand-700 active:scale-95"
        >
          <PlusIcon />
          <span>Add Role</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="mb-0 overflow-hidden rounded-t-xl border-x border-t border-slate-200 bg-[#e9ecef] shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div
          onClick={() => setIsSearchExpanded(!isSearchExpanded)}
          className="flex cursor-pointer items-center justify-between px-4 py-3 transition-colors hover:bg-slate-200/50 dark:hover:bg-gray-700"
        >
          <div className="flex items-center space-x-2 font-bold text-slate-600 dark:text-gray-300">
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
            <span className="text-sm uppercase tracking-tight">
              Search Role
            </span>
          </div>
          {isSearchExpanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
        </div>

        {isSearchExpanded && (
          <div className="border-t border-slate-200 bg-white px-8 pb-8 pt-6 dark:border-gray-700 dark:bg-gray-900">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-600 dark:text-gray-400">
                  ชื่อบทบาท (Role)
                </label>
                <input
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm font-semibold outline-none transition-all focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="ระบุชื่อบทบาท"
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-2">
              <button
                type="button"
                onClick={handleClearSearch}
                className="rounded-lg bg-slate-100 px-6 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-200 dark:bg-gray-700 dark:text-gray-300"
              >
                ล้างค่า
              </button>
              <button
                type="button"
                onClick={handleSearch}
                className="flex items-center space-x-2 rounded-lg bg-brand-500 px-8 py-2 text-sm font-bold text-white shadow-md hover:bg-blue-800 active:scale-95"
              >
                <svg
                  className="h-4 w-4"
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
                <span>ค้นหา</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-b-xl border border-slate-200 bg-white shadow-md dark:border-gray-700 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-slate-300 bg-[#f1f3f5] font-bold dark:border-gray-600 dark:bg-gray-800">
              <tr className="divide-x divide-slate-300 text-[11px] text-slate-600 dark:divide-gray-600 dark:text-gray-400">
                <th className="px-4 py-3">Role Name</th>
                <th className="px-4 py-3">Description</th>
                <th className="w-32 px-4 py-3 text-center">Users</th>
                <th className="w-24 px-4 py-3 text-center">Tool</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    Loading...
                  </td>
                </tr>
              ) : filteredRoles.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    No roles found
                  </td>
                </tr>
              ) : (
                filteredRoles.map((role) => (
                  <tr
                    key={role.code}
                    className="divide-x divide-slate-100 font-semibold text-slate-700 transition-colors hover:bg-blue-50/30 dark:divide-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    <td className="px-4 py-3 font-bold">
                      <span className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-blue-700 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                        {role.code}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-gray-400">
                      {role.description}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-xs font-bold text-slate-600 dark:text-gray-400">
                        {role.userCount}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-center space-x-2">
                        <button
                          onClick={() =>
                            router.push(`/permission/roles/${role.code}`)
                          }
                          className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-700 dark:bg-blue-900/30"
                          title="Edit Permissions"
                        >
                          <PencilIcon />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(role)}
                          className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90 dark:border-red-700 dark:bg-red-900/30"
                          title="Delete Role"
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
        <div className="flex items-center justify-between border-t border-slate-200 bg-[#f8f9fa] px-6 py-4 font-bold text-slate-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
          <div className="text-[11px] uppercase tracking-widest">
            Total {filteredRoles.length} Roles Defined
          </div>
          <div className="text-[10px] uppercase italic tracking-tighter text-brand-500">
            Access Control Management
          </div>
        </div>
      </div>

      {/* Add Role Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        showCloseButton={false}
        className="max-w-md"
      >
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <LockIcon />
            <h3 className="text-lg font-black uppercase tracking-tight">
              เพิ่มบทบาทใหม่ (Add Role)
            </h3>
          </div>
          <button
            onClick={() => setShowAddModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/20"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="space-y-6 p-8">
          <div className="space-y-2">
            <label className="ml-1 text-[11px] font-black uppercase tracking-widest text-slate-400">
              Role Name*
            </label>
            <input
              type="text"
              value={newRole.code}
              onChange={(e) =>
                setNewRole({ ...newRole, code: e.target.value.toUpperCase() })
              }
              placeholder="เช่น WAREHOUSE_MGR"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
            />
          </div>

          <div className="space-y-2">
            <label className="ml-1 text-[11px] font-black uppercase tracking-widest text-slate-400">
              Description
            </label>
            <textarea
              rows={3}
              value={newRole.description}
              onChange={(e) =>
                setNewRole({ ...newRole, description: e.target.value })
              }
              placeholder="ระบุรายละเอียดหน้าที่ของบทบาทนี้..."
              className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
            />
          </div>

          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
            <p className="text-[10px] font-bold uppercase leading-relaxed text-blue-700 dark:text-blue-400">
              หมายเหตุ: ชื่อบทบาทควรเป็นภาษาอังกฤษตัวพิมพ์ใหญ่และไม่มีช่องว่าง
              เพื่อความถูกต้องในการประมวลผลสิทธิ์ในระบบ
            </p>
          </div>
        </div>

        <div className="flex space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
          <button
            onClick={() => setShowAddModal(false)}
            className="flex-1 py-3.5 text-xs font-black uppercase tracking-widest text-slate-400 transition-all hover:text-slate-600"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleAddRole}
            disabled={addLoading || !newRole.code.trim()}
            className="flex flex-1 items-center justify-center space-x-2 rounded-xl border-b-4 border-blue-900 bg-brand-500 py-3.5 text-xs font-black text-white shadow-lg transition-all active:scale-95 disabled:opacity-50"
          >
            <span>{addLoading ? "Saving..." : "Save Role"}</span>
          </button>
        </div>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        showCloseButton={false}
        className="max-w-sm"
      >
        <div className="p-6">
          <h3 className="mb-2 text-lg font-bold text-slate-800 dark:text-white">
            ยืนยันการลบ
          </h3>
          <p className="text-sm text-slate-500 dark:text-gray-400">
            คุณต้องการลบบทบาท{" "}
            <span className="font-bold text-red-600">
              {deleteTarget?.code}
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
              className="flex-1 rounded-lg bg-slate-100 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-200 dark:bg-gray-700 dark:text-gray-300"
            >
              ยกเลิก
            </button>
            <button
              onClick={handleDeleteConfirm}
              disabled={deleteLoading}
              className="flex-1 rounded-lg bg-red-600 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 active:scale-95 disabled:opacity-50"
            >
              {deleteLoading ? "Deleting..." : "ลบ"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
