"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import {
  PlusIcon,
  PencilIcon,
  TrashBinIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ChevronLeftIcon,
  CloseIcon,
  UserIcon,
  LockIcon,
  EnvelopeIcon,
  EyeIcon,
  EyeCloseIcon,
} from "@/icons";
import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { UserListItem, CreateUserRequest, RoleOption } from "@/types/user";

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

export default function UsersContent() {
  const router = useRouter();
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  // Search state
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchUsername, setSearchUsername] = useState("");
  const [searchName, setSearchName] = useState("");
  const [searchRole, setSearchRole] = useState("");
  const [searchStatus, setSearchStatus] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({
    username: "",
    name: "",
    role: "",
    status: "",
  });

  // Create modal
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

  // Delete modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UserListItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get<ApiResponse<UserListItem[]>>("/user");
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
      const res = await api.get<ApiResponse<RoleOption[]>>("/user/roles");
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

  // Client-side filtering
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

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / ITEMS_PER_PAGE));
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
    if (!newUser.username.trim() || !newUser.password.trim() || !newUser.roleCode) return;
    try {
      setCreateLoading(true);
      setCreateError("");
      const res = await api.post<ApiResponse<UserListItem>>("/user", newUser);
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
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      setCreateError(axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการสร้างผู้ใช้");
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
      const res = await api.delete<ApiResponse<object>>(`/user/${deleteTarget.id}`);
      if (res.data.success) {
        setShowDeleteModal(false);
        setDeleteTarget(null);
        fetchUsers();
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      setDeleteError(axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการลบ");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-4 flex flex-col items-center justify-between gap-4 md:flex-row">
        <div className="flex items-center space-x-2">
          <span className="text-slate-500">
            <UserIcon />
          </span>
          <h1 className="text-xl font-semibold text-slate-700 dark:text-white/90">
            จัดการผู้ใช้งาน (Users Management)
          </h1>
        </div>
        <button
          onClick={() => {
            setCreateError("");
            setShowCreateModal(true);
          }}
          className="flex items-center space-x-2 rounded-lg border-b-4 border-blue-900 bg-[#004a99] px-5 py-2.5 text-sm font-medium uppercase text-white shadow-md transition-all hover:bg-[#003366] active:scale-95"
        >
          <PlusIcon />
          <span>Create User</span>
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
            <span className="text-sm uppercase tracking-tight">Search User</span>
          </div>
          {isSearchExpanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
        </div>

        {isSearchExpanded && (
          <div className="border-t border-slate-200 bg-white px-8 pb-8 pt-6 dark:border-gray-700 dark:bg-gray-900">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-600 dark:text-gray-400">
                  Username
                </label>
                <input
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm font-semibold outline-none transition-all focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                  value={searchUsername}
                  onChange={(e) => setSearchUsername(e.target.value)}
                  placeholder="ระบุ Username"
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-600 dark:text-gray-400">
                  ชื่อ-นามสกุล
                </label>
                <input
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm font-semibold outline-none transition-all focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  placeholder="ระบุชื่อหรือนามสกุล"
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-600 dark:text-gray-400">
                  Role
                </label>
                <select
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm font-semibold outline-none transition-all focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                  value={searchRole}
                  onChange={(e) => setSearchRole(e.target.value)}
                >
                  <option value="">ทั้งหมด</option>
                  {roles.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.description || r.code}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-600 dark:text-gray-400">
                  สถานะ
                </label>
                <select
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm font-semibold outline-none transition-all focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                  value={searchStatus}
                  onChange={(e) => setSearchStatus(e.target.value)}
                >
                  <option value="">ทั้งหมด</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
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
                className="flex items-center space-x-2 rounded-lg bg-[#004a99] px-8 py-2 text-sm font-bold text-white shadow-md hover:bg-blue-800 active:scale-95"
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
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Full Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="w-28 px-4 py-3 text-center">Status</th>
                <th className="w-28 px-4 py-3 text-center">Login Attempt</th>
                <th className="w-24 px-4 py-3 text-center">Tool</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Loading...
                  </td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No users found
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="divide-x divide-slate-100 font-semibold text-slate-700 transition-colors hover:bg-blue-50/30 dark:divide-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    <td className="px-4 py-3 font-bold">{user.username}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-lg border px-3 py-1 text-[10px] font-black uppercase tracking-wider ${getRoleBadgeColor(user.roleCode)}`}
                      >
                        {user.roleDescription || user.roleCode}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-gray-400">
                      {[user.fname, user.lname].filter(Boolean).join(" ") || "-"}
                    </td>
                    <td className="px-4 py-3">
                      {user.email ? (
                        <span className="text-blue-600 underline dark:text-blue-400">
                          {user.email}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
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
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`text-xs font-bold ${user.loginAttemptCount > 0 ? "text-amber-600" : "text-slate-400"}`}
                      >
                        {user.loginAttemptCount}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-center space-x-2">
                        <button
                          onClick={() => router.push(`/permission/users/${user.id}`)}
                          className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-700 dark:bg-blue-900/30"
                          title="Edit User"
                        >
                          <PencilIcon />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(user)}
                          className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90 dark:border-red-700 dark:bg-red-900/30"
                          title="Delete User"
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

        {/* Footer / Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-[#f8f9fa] px-6 py-4 font-bold text-slate-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
          <div className="text-[11px] uppercase tracking-widest">
            Showing {filteredUsers.length} Users
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition-all hover:bg-slate-100 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800"
            >
              <ChevronLeftIcon />
            </button>
            <span className="px-3 text-xs">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="rotate-180 rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition-all hover:bg-slate-100 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800"
            >
              <ChevronLeftIcon />
            </button>
          </div>
        </div>
      </div>

      {/* Create User Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        showCloseButton={false}
        className="max-w-lg"
      >
        <div className="flex items-center justify-between border-b border-slate-100 bg-[#004a99] p-6 text-white">
          <div className="flex items-center space-x-3">
            <UserIcon />
            <h3 className="text-lg font-black uppercase tracking-tight">
              สร้างผู้ใช้ใหม่ (Create User)
            </h3>
          </div>
          <button
            onClick={() => setShowCreateModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/20"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="space-y-6 p-8">
          {/* Account Security */}
          <div>
            <h4 className="mb-4 text-[11px] font-black uppercase tracking-widest text-slate-400">
              Account Security
            </h4>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="ml-1 text-[11px] font-black uppercase tracking-widest text-slate-400">
                  Username*
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    <UserIcon />
                  </span>
                  <input
                    type="text"
                    value={newUser.username}
                    onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                    placeholder="ระบุ Username"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-5 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="ml-1 text-[11px] font-black uppercase tracking-widest text-slate-400">
                  Password*
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    <LockIcon />
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    placeholder="ระบุรหัสผ่าน"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-12 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeCloseIcon /> : <EyeIcon />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Profile & Permissions */}
          <div>
            <h4 className="mb-4 text-[11px] font-black uppercase tracking-widest text-slate-400">
              Profile & Permissions
            </h4>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="ml-1 text-[11px] font-black uppercase tracking-widest text-slate-400">
                  Display Name
                </label>
                <input
                  type="text"
                  value={newUser.fname}
                  onChange={(e) => setNewUser({ ...newUser, fname: e.target.value })}
                  placeholder="ระบุชื่อ"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                />
              </div>
              <div className="space-y-2">
                <label className="ml-1 text-[11px] font-black uppercase tracking-widest text-slate-400">
                  Email
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    <EnvelopeIcon />
                  </span>
                  <input
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    placeholder="ระบุอีเมล"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-5 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="ml-1 text-[11px] font-black uppercase tracking-widest text-slate-400">
                    Role*
                  </label>
                  <select
                    value={newUser.roleCode}
                    onChange={(e) => setNewUser({ ...newUser, roleCode: e.target.value })}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                  >
                    <option value="">เลือกบทบาท</option>
                    {roles.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.description || r.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="ml-1 text-[11px] font-black uppercase tracking-widest text-slate-400">
                    Status
                  </label>
                  <select
                    value={newUser.isActive ? "active" : "inactive"}
                    onChange={(e) =>
                      setNewUser({ ...newUser, isActive: e.target.value === "active" })
                    }
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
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
            className="flex-1 py-3.5 text-xs font-black uppercase tracking-widest text-slate-400 transition-all hover:text-slate-600"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleCreateUser}
            disabled={
              createLoading ||
              !newUser.username.trim() ||
              !newUser.password.trim() ||
              !newUser.roleCode
            }
            className="flex flex-1 items-center justify-center space-x-2 rounded-xl border-b-4 border-blue-900 bg-[#004a99] py-3.5 text-xs font-black text-white shadow-lg transition-all active:scale-95 disabled:opacity-50"
          >
            <span>{createLoading ? "Creating..." : "Create User"}</span>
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
            คุณต้องการลบผู้ใช้{" "}
            <span className="font-bold text-red-600">{deleteTarget?.username}</span>{" "}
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
