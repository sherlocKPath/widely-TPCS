"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { LockIcon, CloseIcon, PencilIcon, TrashBinIcon } from "@/icons";
import { Search, Plus, X, Trash2, KeyRound, ChevronDown, ChevronUp, RotateCcw, Pencil } from "lucide-react";
import { toast } from "sonner";
import { usePermission } from "@/hooks/usePermission";
import { roleService } from "@/services/roleService";
import { btn } from "@/styles/button";
import { dt } from "@/styles/dataTable";
import type { ApiResponse } from "@/types/auth";
import type { RoleListItem, CreateRoleRequest } from "@/types/role";
import { Input } from "@/components/ui/input";

export default function RolesContent() {
  const router = useRouter();
  const { canCreate, canEdit, canDelete } = usePermission("/permission/roles");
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

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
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
    try {
      setAddLoading(true);
      const res = await roleService.create(newRole);
      if (res.data.success) {
        setShowAddModal(false);
        setNewRole({ code: "", description: "" });
        fetchRoles(searchTerm || undefined);
        toast.success("เพิ่ม Role สำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      toast.error(axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการสร้างบทบาท");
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
    <div className="p-4 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-brand-500">
            <LockIcon />
          </span>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-white/90">
            จัดการข้อมูลบทบาท
          </h2>
        </div>
        {canCreate && (
          <button
            onClick={() => setShowAddModal(true)}
            className={`${btn.base} ${btn.primary} ${btn.md}`}
          >
            <Plus className="h-4 w-4" />
            <span>เพิ่มบทบาท</span>
          </button>
        )}
      </div>

      <div className={dt.wrapper}>
        {/* Search Bar */}
        <div
          onClick={() => setIsSearchExpanded(!isSearchExpanded)}
          className={dt.searchBar}
        >
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
            <Search className="h-4 w-4 text-brand-500" />
            <span className="text-sm font-bold">ค้นหา</span>
          </div>
          {isSearchExpanded ? <ChevronUp className="h-4 w-4 text-gray-500" /> : <ChevronDown className="h-4 w-4 text-gray-500" />}
        </div>

        {isSearchExpanded && (
          <form onSubmit={handleSearchSubmit} className={dt.searchForm}>
            <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  ชื่อบทบาท (Role)
                </label>
                <div className="relative w-full overflow-hidden transition-all duration-300 md:w-80">
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="ระบุชื่อบทบาท"
                    className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      onClick={() => setSearchInput("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={handleClearSearch}
                className={`${btn.base} ${btn.secondary} ${btn.md}`}
              >
                <RotateCcw className="h-4 w-4" />
                ล้างค่า
              </button>
              <button
                type="submit"
                className={`${btn.base} ${btn.primary} ${btn.md}`}
              >
                <Search className="h-4 w-4" />
                ค้นหา
              </button>
            </div>
          </form>
        )}

        {/* Table */}
        <div className={dt.scrollArea}>
          <table className={dt.table}>
            <thead className={dt.thead}>
              <tr>
                <th className={`${dt.th} w-48`}>ชื่อบทบาท</th>
                <th className={dt.th}>คำอธิบาย</th>
                <th className={`${dt.thCenter} w-32`}>จำนวนผู้ใช้</th>
                <th className={`${dt.thCenter} w-32`}>Tool</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {loading ? (
                <tr>
                  <td colSpan={4} className={dt.empty}>
                    กำลังโหลดข้อมูล...
                  </td>
                </tr>
              ) : filteredRoles.length === 0 ? (
                <tr>
                  <td colSpan={4} className={dt.empty}>
                    ไม่พบข้อมูลที่ค้นหา...
                  </td>
                </tr>
              ) : (
                filteredRoles.map((role) => (
                  <tr key={role.code} className={dt.tr}>
                    <td className={dt.td}>
                      <span className="font-bold text-brand-600 dark:text-brand-400">
                        {role.code}
                      </span>
                    </td>
                    <td className={dt.tdMuted}>{role.description}</td>
                    <td className={dt.tdCenter}>
                      <span className="text-xs font-bold text-gray-600 dark:text-gray-400">
                        {role.userCount}
                      </span>
                    </td>
                    <td className={dt.td}>
                      <div className="flex justify-center space-x-2">
                        {canEdit && (
                          <button
                            onClick={() =>
                              router.push(`/permission/roles/${role.code}`)
                            }
                            className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-700 dark:bg-blue-900/30"
                            title="Edit Permissions"
                          >
                            <PencilIcon />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDeleteClick(role)}
                            className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90 dark:border-red-700 dark:bg-red-900/30"
                            title="Delete Role"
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
              เพิ่มบทบาทใหม่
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
            <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
              Role Code <span className="text-error-500">*</span>
            </label>
            <Input
              type="text"
              value={newRole.code}
              onChange={(e) => {
                const filtered = e.target.value
                  .toUpperCase()
                  .replace(/[^A-Z_]/g, "");
                setNewRole({ ...newRole, code: filtered });
              }}
              placeholder="เช่น WAREHOUSE_MGR"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
              Description
            </label>
            <textarea
              rows={3}
              value={newRole.description}
              onChange={(e) =>
                setNewRole({ ...newRole, description: e.target.value })
              }
              placeholder="ระบุรายละเอียดหน้าที่ของบทบาทนี้..."
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none dark:bg-input/30"
            />
          </div>

          <div className="rounded-lg border border-brand-200 bg-brand-50 p-4 dark:border-brand-800 dark:bg-brand-900/20">
            <p className="text-xs font-medium text-brand-700 dark:text-brand-400">
              หมายเหตุ: ชื่อบทบาทควรเป็นภาษาอังกฤษตัวพิมพ์ใหญ่และไม่มีช่องว่าง
              เพื่อความถูกต้องในการประมวลผลสิทธิ์ในระบบ
            </p>
          </div>
        </div>

        <div className="flex justify-end space-x-3 border-t border-slate-200 bg-slate-50 p-4 dark:border-gray-700 dark:bg-gray-800/50">
          <button
            onClick={() => setShowAddModal(false)}
            className={`${btn.base} ${btn.secondary} ${btn.md}`}
          >
            ยกเลิก
          </button>
          <button
            onClick={() => {
              if (!newRole.code || !newRole.code.trim()) {
                toast.error("กรุณาระบุ Role Code");
                return;
              }
              if (!/^[A-Z][A-Z_]*$/.test(newRole.code.trim())) {
                toast.error(
                  "Role Code ต้องเป็นภาษาอังกฤษตัวพิมพ์ใหญ่ (A-Z) และ _ เท่านั้น"
                );
                return;
              }
              handleAddRole();
            }}
            disabled={addLoading}
            className={`${btn.base} ${btn.primary} ${btn.md}`}
          >
            <span>{addLoading ? "กำลังบันทึก..." : "บันทึก"}</span>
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
          <div className="mt-6 flex justify-end space-x-3">
            <button
              onClick={() => setShowDeleteModal(false)}
              className={`${btn.base} ${btn.secondary} ${btn.md}`}
            >
              ยกเลิก
            </button>
            <button
              onClick={handleDeleteConfirm}
              disabled={deleteLoading}
              className={`${btn.base} ${btn.danger} ${btn.md}`}
            >
              {deleteLoading ? "Deleting..." : "ลบ"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
