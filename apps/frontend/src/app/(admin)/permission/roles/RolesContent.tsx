"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { LockIcon, CloseIcon, PencilIcon, TrashBinIcon } from "@/icons";
import { Search, Plus, X, Trash2, KeyRound, ChevronDown, ChevronUp, RotateCcw, Pencil, Info, Shield } from "lucide-react";
import { toast } from "sonner";
import { usePermission } from "@/hooks/usePermission";
import { roleService } from "@/services/roleService";
import { btn } from "@/styles/button";
import { dt } from "@/styles/dataTable";
import type { ApiResponse } from "@/types/auth";
import type { RoleListItem, CreateRoleRequest } from "@/types/role";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import TableLoader from "@/components/ui/TableLoader";
import { validateRoleCode } from "@/lib/validationForm";
import { form } from "@/styles/inputForm";

function readUrlSearch(): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("q") || "";
}

export default function RolesContent() {
  const router = useRouter();
  const pathname = usePathname();
  const { canCreate, canEdit, canDelete } = usePermission("/permission/roles");
  const [roles, setRoles] = useState<RoleListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchTerm, setSearchTerm] = useState(() => readUrlSearch());
  const [searchInput, setSearchInput] = useState(searchTerm);

  useEffect(() => {
    const params = new URLSearchParams();
    if (searchTerm) params.set("q", searchTerm);
    const qs = params.toString();
    const newUrl = qs ? `${pathname}?${qs}` : pathname;
    const current = window.location.pathname + window.location.search;
    if (current !== newUrl) {
      window.history.replaceState(null, "", newUrl);
    }
  }, [searchTerm, pathname]);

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
    fetchRoles(searchTerm || undefined);
  }, [fetchRoles, searchTerm]);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSearchTerm(searchInput);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setSearchTerm("");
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
    const errorMsg = validateRoleCode(newRole.code);
    if (errorMsg) {
      toast.error(errorMsg);
      return;
    }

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
            <Shield />
          </span>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-white/90">
            จัดการข้อมูลบทบาท
          </h2>
        </div>
        {canCreate && (
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-brand-500 hover:bg-brand-600 flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-md transition active:scale-95"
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
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  ชื่อบทบาท
                </Label>
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="ระบุชื่อบทบาท"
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
                <th className={`${dt.th} w-48`}>ชื่อบทบาท</th>
                <th className={dt.th}>คำอธิบาย</th>
                <th className={`${dt.thCenter} w-32`}>จำนวนผู้ใช้</th>
                <th className={`${dt.thCenter} w-32`}>จัดการ</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {loading ? (
                <TableLoader colSpan={4} />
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
        disableClickOutside={true}
        className="max-w-lg"
      >
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Shield />
            <h3 className="text-lg font-black uppercase tracking-tight">
              เพิ่มบทบาทใหม่
            </h3>
          </div>
          <button
            onClick={() => setShowAddModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/10"
          >
            <X size={24} />
          </button>
        </div>

        <div className="space-y-6 p-8">
          <div className={form.field}>
            <Label className={form.label}>
              Role Code *
            </Label>
            <Input
              value={newRole.code}
              onChange={(e) => {
                const filtered = e.target.value
                  .toUpperCase()
                  .replace(/[^A-Z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/? ]/g, "");
                setNewRole({ ...newRole, code: filtered });
              }}
              placeholder="เช่น WAREHOUSE_MGR"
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
            <Label className={form.label}>
              คำอธิบาย
            </Label>
            <textarea
              rows={4}
              value={newRole.description}
              onChange={(e) =>
                setNewRole({ ...newRole, description: e.target.value })
              }
              placeholder="ระบุรายละเอียดหน้าที่ของบทบาทนี้..."
              className={`${form.input} resize-none`}
            />
          </div>
        </div>

        <div className="flex space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
          <button
            onClick={() => setShowAddModal(false)}
            className={`${btn.base} ${btn.md} ${btn.secondary} flex-1 uppercase`}
          >
            ยกเลิก
          </button>
          <button
            onClick={() => {
              const errorMsg = validateRoleCode(newRole.code);
              if (errorMsg) {
                toast.error(errorMsg);
                return;
              }
              handleAddRole();
            }}
            disabled={addLoading || !newRole.code.trim()}
            className={`${btn.base} ${btn.md} ${btn.primary} flex-1 uppercase`}
          >
            <span>{addLoading ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</span>
          </button>
        </div>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        showCloseButton={false}
        disableClickOutside={true}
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
