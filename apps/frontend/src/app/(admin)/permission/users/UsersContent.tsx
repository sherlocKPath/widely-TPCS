"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import {
  PlusIcon,
  PencilIcon,
  TrashBinIcon,
  ChevronDownIcon,
  CloseIcon,
  UserIcon,
  LockIcon,
  EnvelopeIcon,
  EyeIcon,
  EyeCloseIcon,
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
import { toast } from "sonner";
import { userService } from "@/services/userService";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm"; // 1. Import form styles
import { 
  validateUsername, 
  validatePassword, 
  validateFullName, 
  validateEmail 
} from "@/lib/validationForm";
import type { ApiResponse } from "@/types/auth";
import type { UserListItem, CreateUserRequest, RoleOption } from "@/types/user";
import { RotateCcw, Search, ChevronDown, ChevronUp, Plus, UserCog, X, Info } from "lucide-react";
import { usePermission } from "@/hooks/usePermission";

const ITEMS_PER_PAGE = 8;

const ROLE_BADGE_COLORS: Record<string, string> = {
  SUPERADMIN:
    "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-900/30 dark:text-rose-400",
  SUPERVISOR:
    "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  OPERATOR:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
  ACCOUNTING:
    "border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
};

const DEFAULT_BADGE =
  "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400";

function getRoleBadgeColor(roleCode: string) {
  return ROLE_BADGE_COLORS[roleCode.toUpperCase()] || DEFAULT_BADGE;
}

type UserFilters = {
  username: string;
  name: string;
  role: string;
  status: string;
};

const EMPTY_FILTERS: UserFilters = {
  username: "",
  name: "",
  role: "",
  status: "",
};

function readUrlState(): { page: number; filters: UserFilters } {
  if (typeof window === "undefined") {
    return { page: 1, filters: EMPTY_FILTERS };
  }
  const params = new URLSearchParams(window.location.search);
  const page = Math.max(1, parseInt(params.get("page") || "1", 10) || 1);
  return {
    page,
    filters: {
      username: params.get("username") || "",
      name: params.get("name") || "",
      role: params.get("role") || "",
      status: params.get("status") || "",
    },
  };
}

export default function UsersContent() {
  const router = useRouter();
  const pathname = usePathname();
  const { canCreate, canEdit, canDelete } = usePermission("/permission/users");
  // ... (State declarations remain same)
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(() => readUrlState().page);

  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<UserFilters>(
    () => readUrlState().filters,
  );
  const [searchUsername, setSearchUsername] = useState(appliedFilters.username);
  const [searchName, setSearchName] = useState(appliedFilters.name);
  const [searchRole, setSearchRole] = useState(appliedFilters.role);
  const [searchStatus, setSearchStatus] = useState(appliedFilters.status);

  useEffect(() => {
    const params = new URLSearchParams();
    if (currentPage > 1) params.set("page", String(currentPage));
    if (appliedFilters.username) params.set("username", appliedFilters.username);
    if (appliedFilters.name) params.set("name", appliedFilters.name);
    if (appliedFilters.role) params.set("role", appliedFilters.role);
    if (appliedFilters.status) params.set("status", appliedFilters.status);
    const qs = params.toString();
    const newUrl = qs ? `${pathname}?${qs}` : pathname;
    const current = window.location.pathname + window.location.search;
    if (current !== newUrl) {
      window.history.replaceState(null, "", newUrl);
    }
  }, [currentPage, appliedFilters, pathname]);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newUser, setNewUser] = useState<CreateUserRequest>({
    username: "",
    password: "",
    fname: "",
    lname: "",
    email: "",
    roleCode: "",
    isActive: true,
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UserListItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // ... (Fetch logic remains same)
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await userService.getAll();
      if (res.data.success && res.data.data) {
        setUsers(res.data.data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRoles = useCallback(async () => {
    try {
      const res = await userService.getRoleOptions();
      if (res.data.success && res.data.data) {
        setRoles(res.data.data);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchUsers();
    fetchRoles();
  }, [fetchUsers, fetchRoles]);

  // ... (Filter & Handlers logic remains same)
  const filteredUsers = useMemo(() => {
    let result = users;
    if (appliedFilters.username) {
      const term = appliedFilters.username.toLowerCase();
      result = result.filter(
        (u) => u.username && u.username.toLowerCase().includes(term),
      );
    }
    if (appliedFilters.name) {
      const term = appliedFilters.name.toLowerCase();
      result = result.filter(
        (u) =>
          (u.fname && u.fname.toLowerCase().includes(term)) ||
          (u.lname && u.lname.toLowerCase().includes(term)),
      );
    }
    if (appliedFilters.role) {
      result = result.filter((u) => u.roleCode === appliedFilters.role);
    }
    if (appliedFilters.status) {
      const isActive = appliedFilters.status === "active";
      result = result.filter((u) => u.isActive === isActive);
    }
    return result;
  }, [users, appliedFilters]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / ITEMS_PER_PAGE),
  );
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  const handleSearch = () => {
    setAppliedFilters({
      username: searchUsername,
      name: searchName,
      role: searchRole,
      status: searchStatus,
    });
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setSearchUsername("");
    setSearchName("");
    setSearchRole("");
    setSearchStatus("");
    setAppliedFilters({ username: "", name: "", role: "", status: "" });
    setCurrentPage(1);
  };

  const handleCreateUser = async () => {
    const usernameErr = validateUsername(newUser.username);
    if (usernameErr) {
      setCreateError(usernameErr);
      return;
    }

    const passwordErr = validatePassword(newUser.password);
    if (passwordErr) {
      setCreateError(passwordErr);
      return;
    }

    const fnameErr = validateFullName(newUser.fname, "ชื่อ (First Name)");
    if (fnameErr) {
      setCreateError(fnameErr);
      return;
    }

    const lnameErr = validateFullName(newUser.lname, "นามสกุล (Last Name)");
    if (lnameErr) {
      setCreateError(lnameErr);
      return;
    }

    if (newUser.email.trim()) {
      const emailErr = validateEmail(newUser.email);
      if (emailErr) {
        setCreateError(emailErr);
        return;
      }
    }

    if (!newUser.roleCode) {
      setCreateError("กรุณาเลือกบทบาท (Role)");
      return;
    }
    try {
      setCreateLoading(true);
      setCreateError("");
      const res = await userService.create(newUser);
      if (res.data.success) {
        setShowCreateModal(false);
        setNewUser({
          username: "",
          password: "",
          fname: "",
          lname: "",
          email: "",
          roleCode: "",
          isActive: true,
        });
        setShowPassword(false);
        fetchUsers();
        toast.success("สร้างผู้ใช้งานสำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      setCreateError(
        axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการสร้างผู้ใช้",
      );
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDeleteClick = (user: UserListItem) => {
    setDeleteTarget(user);
    setDeleteError("");
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteLoading(true);
      setDeleteError("");
      const res = await userService.delete(deleteTarget.id);
      if (res.data.success) {
        setShowDeleteModal(false);
        setDeleteTarget(null);
        fetchUsers();
        toast.success("ลบผู้ใช้งานสำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      setDeleteError(
        axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการลบ",
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-4 p-4 md:p-6 ">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-brand-500">
            <UserCog />
          </span>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-white/90">
            จัดการข้อมูลผู้ใช้งาน
          </h2>
        </div>
        {canCreate && (
          <button
            onClick={() => {
              setCreateError("");
              setShowCreateModal(true);
            }}
            className="bg-brand-500 hover:bg-brand-600 flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-md transition active:scale-95"
          >
            <Plus className="h-4 w-4" />
            <span>สร้างบัญชีผู้ใช้</span>
          </button>
        )}
      </div>

      {/* Main Content Container */}
      <div className={dt.wrapper}>
        {/* Search Header */}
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

        {/* Search Form (Using form styles) */}
        {isSearchExpanded && (
          <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }} className={dt.searchForm}>
            <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">ชื่อผู้ใช้</Label>
                <Input
                  value={searchUsername}
                  onChange={(e) => setSearchUsername(e.target.value)}
                  placeholder="ระบุชื่อผู้ใช้"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">ชื่อ-นามสกุล</Label>
                <Input
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  placeholder="ระบุชื่อหรือนามสกุล"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">บทบาท</Label>
                <Select
                  value={searchRole || "__all__"}
                  onValueChange={(val) => setSearchRole(val === "__all__" ? "" : val)}
                >
                  <SelectTrigger className="focus:border-brand-500 w-full cursor-pointer rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition dark:border-gray-700 dark:bg-gray-900 dark:text-white">
                    <SelectValue placeholder="ทั้งหมด" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">ทั้งหมด</SelectItem>
                    {roles.map((r) => (
                      <SelectItem key={r.code} value={r.code}>
                        {r.description || r.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                  <SelectContent>
                    <SelectItem value="__all__">ทั้งหมด</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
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

        {/* Table Content */}
        <div className={dt.scrollArea}>
          <table className={dt.table}>
            <thead className={dt.thead}>
              <tr>
                <th className={dt.th}>ชื่อผู้ใช้</th>
                <th className={dt.th}>บทบาท</th>
                <th className={dt.th}>ชื่อ - นามสกุล</th>
                <th className={dt.th}>อีเมล</th>
                <th className={`${dt.thCenter} w-28`}>สถานะ</th>
                <th className={`${dt.thCenter} w-32`}>Login Attempt</th>
                <th className={`${dt.thCenter} w-24`}>จัดการ</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {loading ? (
                <TableLoader colSpan={7} />
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className={dt.empty}>
                    No users found
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user) => (
                  <tr key={user.id} className={dt.tr}>
                    <td className={`${dt.td} font-bold`}>{user.username}</td>
                    <td className={dt.td}>
                      <span
                        // className={`rounded-lg border px-3 py-1 text-[10px] font-black tracking-wider uppercase ${getRoleBadgeColor(user.roleCode)}`}
                      >
                        {user.roleDescription || user.roleCode}
                      </span>
                    </td>
                    <td className={`${dt.tdMuted}`}>
                      {[user.fname, user.lname].filter(Boolean).join(" ") ||
                        "-"}
                    </td>
                    <td className={dt.td}>
                      {user.email ? (
                        <span className="text-blue-600 underline dark:text-blue-400">
                          {user.email}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className={dt.tdCenter}>
                      {user.isActive ? (
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                          Active
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className={dt.tdCenter}>
                      <span
                        className={`text-xs font-bold ${user.loginAttemptCount > 0 ? "text-amber-600" : "text-slate-400"}`}
                      >
                        {user.loginAttemptCount}
                      </span>
                    </td>
                    <td className={dt.td}>
                      <div className="flex justify-center space-x-2">
                        {canEdit && (
                          <button
                            onClick={() =>
                              router.push(`/permission/users/${user.id}`)
                            }
                            className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-700 dark:bg-blue-900/30"
                            title="Edit User"
                          >
                            <PencilIcon />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDeleteClick(user)}
                            className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90 dark:border-red-700 dark:bg-red-900/30"
                            title="Delete User"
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
          totalCount={filteredUsers.length}
          pageSize={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Create User Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        showCloseButton={false}
        disableClickOutside={true}
        className="max-w-2xl"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <UserCog />
            <h3 className="text-lg font-black tracking-tight uppercase">
              สร้างผู้ใช้ใหม่
            </h3>
          </div>
          <button
            onClick={() => setShowCreateModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/10"
          >
            <X size={24} />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto space-y-6 p-8">
          {/* Account Security Section */}
          <div>
            <h4 className="mb-4 text-[11px] font-black tracking-widest text-slate-400 uppercase">
              Account Security
            </h4>
            <div className="space-y-4">
              <div className={form.field}>
                <Label className={form.label}>ชื่อผู้ใช้ *</Label>
                <div className="relative">
                  <span className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400">
                    <UserIcon />
                  </span>
                  <Input
                    type="text"
                    value={newUser.username}
                    onChange={(e) =>
                      setNewUser({ ...newUser, username: e.target.value })
                    }
                    placeholder="ระบุชื่อผู้ใช้"
                    className={`${form.input} pr-5 pl-12`}
                  />
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-blue-500 dark:text-blue-400">
                  <Info className="h-4 w-4 shrink-0" />
                  <span className="text-[11px] font-medium sm:text-xs">
                    อนุญาตเฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข จุด (.) และขีดล่าง (_) ความยาวอย่างน้อย 4 ตัวอักษร
                  </span>
                </div>
              </div>
              <div className={form.field}>
                <Label className={form.label}>รหัสผ่าน *</Label>
                <div className="relative">
                  <span className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400">
                    <LockIcon />
                  </span>
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={newUser.password}
                    onChange={(e) =>
                      setNewUser({ ...newUser, password: e.target.value })
                    }
                    placeholder="ระบุรหัสผ่าน"
                    className={`${form.input} pr-12 pl-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute top-1/2 right-4 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeCloseIcon /> : <EyeIcon />}
                  </button>
                </div>
                <div className="mt-1.5 flex items-start gap-1.5 text-blue-500 dark:text-blue-400">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="text-[11px] font-medium sm:text-xs">
                    ความยาวอย่างน้อย 8 ตัวอักษร และต้องประกอบด้วยตัวพิมพ์ใหญ่ พิมพ์เล็ก ตัวเลข และอักขระพิเศษ (@$!%*?&) อย่างละ 1 ตัว
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Profile & Permissions Section */}
          <div>
            <h4 className="mb-4 text-[11px] font-black tracking-widest text-slate-400 uppercase">
              Profile & Permissions
            </h4>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className={form.field}>
                  <Label className={form.label}>ชื่อ *</Label>
                  <Input
                    type="text"
                    value={newUser.fname}
                    onChange={(e) =>
                      setNewUser({ ...newUser, fname: e.target.value })
                    }
                    placeholder="ระบุชื่อ"
                    className={form.input}
                  />
                </div>
                <div className={form.field}>
                  <Label className={form.label}>นามสกุล *</Label>
                  <Input
                    type="text"
                    value={newUser.lname}
                    onChange={(e) =>
                      setNewUser({ ...newUser, lname: e.target.value })
                    }
                    placeholder="ระบุนามสกุล"
                    className={form.input}
                  />
                </div>
              </div>
              <div className={form.field}>
                <Label className={form.label}>อีเมล</Label>
                <div className="relative">
                  <span className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400">
                    <EnvelopeIcon />
                  </span>
                  <Input
                    type="email"
                    value={newUser.email}
                    onChange={(e) =>
                      setNewUser({ ...newUser, email: e.target.value })
                    }
                    placeholder="ระบุอีเมล"
                    className={`${form.input} pr-5 pl-12`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className={form.field}>
                  <Label className={form.label}>บทบาท *</Label>
                  <Select
                    value={newUser.roleCode}
                    onValueChange={(val) =>
                      setNewUser({ ...newUser, roleCode: val })
                    }
                  >
                    <SelectTrigger className={form.select}>
                      <SelectValue placeholder="เลือกบทบาท" />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((r) => (
                        <SelectItem key={r.code} value={r.code}>
                          {r.description || r.code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Status Toggle Switch */}
                <div className={form.field}>
                  <Label className={form.label}>สถานะ</Label>
                  <div
                    onClick={() =>
                      setNewUser({ ...newUser, isActive: !newUser.isActive })
                    }
                    className={`flex h-[42px] w-full cursor-pointer items-center justify-between rounded-xl border px-4 transition-all ${newUser.isActive
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-slate-50 text-slate-500"
                      }`}
                  >
                    <span className="text-sm font-bold">
                      {newUser.isActive ? "Active" : "Inactive"}
                    </span>
                    <div
                      className={`relative h-6 w-11 rounded-full transition-colors ${newUser.isActive ? "bg-emerald-500" : "bg-slate-300"
                        }`}
                    >
                      <span
                        className={`absolute top-1 left-1 h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${newUser.isActive ? "translate-x-5" : "translate-x-0"
                          }`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {createError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
              {createError}
            </div>
          )}
        </div>

        <div className="flex space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
          <button
            onClick={() => setShowCreateModal(false)}
            className={`${btn.base} ${btn.md} ${btn.secondary} flex-1 uppercase`}
          >
            ยกเลิก
          </button>
          <button
            onClick={handleCreateUser}
            disabled={
              createLoading ||
              !newUser.username.trim() ||
              !newUser.password.trim() ||
              !newUser.fname.trim() ||
              !newUser.lname.trim() ||
              !newUser.roleCode
            }
            className={`${btn.base} ${btn.md} ${btn.primary} flex-1 uppercase`}
          >
            <span>{createLoading ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</span>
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
        {/* ... (Delete modal content remains same, structure is simple enough) ... */}
        <div className="p-6">
          <h3 className="mb-2 text-lg font-bold text-slate-800 dark:text-white">
            ยืนยันการลบ
          </h3>
          <p className="text-sm text-slate-500 dark:text-gray-400">
            คุณต้องการลบผู้ใช้{" "}
            <span className="font-bold text-red-600">
              {deleteTarget?.username}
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
              {deleteLoading ? "Deleting..." : "ลบ"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
