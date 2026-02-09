"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  UserCircleIcon,
  LockIcon,
  ChevronLeftIcon,
  EnvelopeIcon,
  EyeIcon,
  EyeCloseIcon,
} from "@/icons";
import api from "@/lib/api";
import type { ApiResponse } from "@/types/auth";
import type { UserDetail, UpdateUserRequest, RoleOption } from "@/types/user";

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

export default function UserSettingsContent({ userId }: { userId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"profile" | "password">("profile");
  const [saveMessage, setSaveMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // User data
  const [user, setUser] = useState<UserDetail | null>(null);
  const [roles, setRoles] = useState<RoleOption[]>([]);

  // Profile form
  const [formEmail, setFormEmail] = useState("");
  const [formRoleCode, setFormRoleCode] = useState("");
  const [formFname, setFormFname] = useState("");
  const [formLname, setFormLname] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);

  // Password form
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [userRes, rolesRes] = await Promise.all([
        api.get<ApiResponse<UserDetail>>(`/user/${userId}`),
        api.get<ApiResponse<RoleOption[]>>("/user/roles"),
      ]);

      if (userRes.data.success && userRes.data.data) {
        const u = userRes.data.data;
        setUser(u);
        setFormEmail(u.email || "");
        setFormRoleCode(u.roleCode);
        setFormFname(u.fname || "");
        setFormLname(u.lname || "");
        setFormPhone(u.phone || "");
        setFormIsActive(u.isActive);
      }
      if (rolesRes.data.success && rolesRes.data.data) {
        setRoles(rolesRes.data.data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDiscardChanges = () => {
    if (!user) return;
    if (activeTab === "profile") {
      setFormEmail(user.email || "");
      setFormRoleCode(user.roleCode);
      setFormFname(user.fname || "");
      setFormLname(user.lname || "");
      setFormPhone(user.phone || "");
      setFormIsActive(user.isActive);
    } else {
      setNewPassword("");
      setConfirmPassword("");
    }
    setSaveMessage(null);
  };

  const handleSave = async () => {
    setSaveMessage(null);

    if (activeTab === "profile") {
      try {
        setSaving(true);
        const payload: UpdateUserRequest = {
          fname: formFname,
          lname: formLname,
          email: formEmail,
          phone: formPhone,
          roleCode: formRoleCode,
          isActive: formIsActive,
        };
        const res = await api.put<ApiResponse<object>>(`/user/${userId}`, payload);
        if (res.data.success) {
          setSaveMessage({ type: "success", text: "บันทึกข้อมูลสำเร็จ" });
          loadData();
          setTimeout(() => setSaveMessage(null), 3000);
        }
      } catch {
        setSaveMessage({ type: "error", text: "เกิดข้อผิดพลาดในการบันทึก" });
      } finally {
        setSaving(false);
      }
    } else {
      // Password tab
      if (!newPassword.trim()) {
        setSaveMessage({ type: "error", text: "กรุณาระบุรหัสผ่านใหม่" });
        return;
      }
      if (newPassword !== confirmPassword) {
        setSaveMessage({ type: "error", text: "รหัสผ่านไม่ตรงกัน" });
        return;
      }
      try {
        setSaving(true);
        const res = await api.post<ApiResponse<object>>(
          `/user/${userId}/change-password`,
          { newPassword },
        );
        if (res.data.success) {
          setSaveMessage({ type: "success", text: "เปลี่ยนรหัสผ่านสำเร็จ" });
          setNewPassword("");
          setConfirmPassword("");
          setTimeout(() => setSaveMessage(null), 3000);
        }
      } catch {
        setSaveMessage({ type: "error", text: "เกิดข้อผิดพลาดในการเปลี่ยนรหัสผ่าน" });
      } finally {
        setSaving(false);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400">
        Loading...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400">
        User not found
      </div>
    );
  }

  const avatarInitial = (user.fname || user.username || "U").charAt(0).toUpperCase();
  const fullName = [user.fname, user.lname].filter(Boolean).join(" ") || user.username || "-";

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-col items-center justify-between gap-4 px-0 pt-2 md:flex-row">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push("/permission/users")}
            className="rounded-2xl border border-slate-200 bg-white p-3 text-slate-600 shadow-sm transition-all hover:bg-slate-100 active:scale-90 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
          >
            <ChevronLeftIcon />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-blue-600">
                {activeTab === "profile" ? <UserCircleIcon /> : <LockIcon />}
              </span>
              <h1 className="text-2xl font-black uppercase tracking-tight text-slate-800 dark:text-white">
                {activeTab === "profile" ? "Profile" : "Security"}
              </h1>
            </div>
            <p className="text-sm font-bold text-slate-500 dark:text-gray-400">
              {activeTab === "profile"
                ? "แก้ไขข้อมูลส่วนตัวและบทบาทของผู้ใช้"
                : "เปลี่ยนรหัสผ่านผู้ใช้"}
            </p>
          </div>
        </div>
        <button
          onClick={() => router.push("/permission/users")}
          className="flex items-center space-x-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition-all hover:bg-slate-100 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
        >
          <ChevronLeftIcon />
          <span>BACK TO LIST</span>
        </button>
      </div>

      {/* Main Layout: 2-column */}
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Left Sidebar */}
        <div className="w-full lg:w-72">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900">
            {/* Profile identity */}
            <div className="flex flex-col items-center bg-gradient-to-b from-[#001d3d] to-[#003566] px-6 pb-6 pt-8 text-white">
              <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-white/20 text-3xl font-black">
                {avatarInitial}
              </div>
              <h3 className="text-lg font-bold">{fullName}</h3>
              <span
                className={`mt-2 rounded-lg border px-3 py-1 text-[10px] font-black uppercase tracking-wider ${getRoleBadgeColor(user.roleCode)}`}
              >
                {user.roleDescription || user.roleCode}
              </span>
            </div>

            {/* Tab Nav */}
            <div className="p-4">
              <button
                onClick={() => {
                  setActiveTab("profile");
                  setSaveMessage(null);
                }}
                className={`mb-2 flex w-full items-center space-x-3 rounded-xl px-4 py-3 text-sm font-bold transition-all ${
                  activeTab === "profile"
                    ? "bg-blue-50 text-[#004a99] dark:bg-blue-900/30 dark:text-blue-400"
                    : "text-slate-500 hover:bg-slate-50 dark:text-gray-400 dark:hover:bg-gray-800"
                }`}
              >
                <UserCircleIcon />
                <span>Profile</span>
              </button>
              <button
                onClick={() => {
                  setActiveTab("password");
                  setSaveMessage(null);
                }}
                className={`flex w-full items-center space-x-3 rounded-xl px-4 py-3 text-sm font-bold transition-all ${
                  activeTab === "password"
                    ? "bg-blue-50 text-[#004a99] dark:bg-blue-900/30 dark:text-blue-400"
                    : "text-slate-500 hover:bg-slate-50 dark:text-gray-400 dark:hover:bg-gray-800"
                }`}
              >
                <LockIcon />
                <span>Change Password</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Content */}
        <div className="flex-1">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900">
            {activeTab === "profile" ? (
              <div className="p-8">
                {/* Email + Role */}
                <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                      Email
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                        <EnvelopeIcon />
                      </span>
                      <input
                        type="email"
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        placeholder="ระบุอีเมล"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-5 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                      System Role
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                        <LockIcon />
                      </span>
                      <select
                        value={formRoleCode}
                        onChange={(e) => setFormRoleCode(e.target.value)}
                        className="w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-5 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                      >
                        {roles.map((r) => (
                          <option key={r.code} value={r.code}>
                            {r.description || r.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Personal Information */}
                <div className="mb-8">
                  <h4 className="mb-4 text-[11px] font-black uppercase tracking-widest text-slate-400">
                    Personal Information
                  </h4>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                        First Name
                      </label>
                      <input
                        type="text"
                        value={formFname}
                        onChange={(e) => setFormFname(e.target.value)}
                        placeholder="ระบุชื่อ"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                        Last Name
                      </label>
                      <input
                        type="text"
                        value={formLname}
                        onChange={(e) => setFormLname(e.target.value)}
                        placeholder="ระบุนามสกุล"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                        Phone
                      </label>
                      <input
                        type="text"
                        value={formPhone}
                        onChange={(e) => setFormPhone(e.target.value)}
                        placeholder="ระบุเบอร์โทร"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                      />
                    </div>
                  </div>
                </div>

                {/* Account Visibility */}
                <div>
                  <h4 className="mb-4 text-[11px] font-black uppercase tracking-widest text-slate-400">
                    Account Visibility
                  </h4>
                  <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-6 py-4 dark:border-gray-700 dark:bg-gray-800">
                    <div>
                      <p className="text-sm font-bold text-slate-700 dark:text-gray-200">
                        {formIsActive ? "Active" : "Inactive"}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formIsActive
                          ? "ผู้ใช้สามารถเข้าสู่ระบบได้"
                          : "ผู้ใช้ถูกปิดการใช้งาน"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFormIsActive(!formIsActive)}
                      className={`relative h-7 w-12 rounded-full transition-colors ${
                        formIsActive ? "bg-emerald-500" : "bg-slate-300 dark:bg-gray-600"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-md transition-transform ${
                          formIsActive ? "translate-x-5" : "translate-x-0.5"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Password Tab */
              <div className="p-8">
                <div className="max-w-md space-y-6">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                      New Password
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                        <LockIcon />
                      </span>
                      <input
                        type={showNewPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="ระบุรหัสผ่านใหม่"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-12 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showNewPassword ? <EyeCloseIcon /> : <EyeIcon />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                        <LockIcon />
                      </span>
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="ยืนยันรหัสผ่านใหม่"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-12 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showConfirmPassword ? <EyeCloseIcon /> : <EyeIcon />}
                      </button>
                    </div>
                  </div>
                  {newPassword && confirmPassword && newPassword !== confirmPassword && (
                    <p className="text-sm font-bold text-red-500">
                      รหัสผ่านไม่ตรงกัน
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Footer Actions */}
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-8 py-5 dark:border-gray-700 dark:bg-gray-800">
              <div>
                {saveMessage && (
                  <span
                    className={`text-sm font-bold ${
                      saveMessage.type === "success"
                        ? "text-emerald-600"
                        : "text-red-600"
                    }`}
                  >
                    {saveMessage.text}
                  </span>
                )}
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={handleDiscardChanges}
                  className="rounded-xl px-6 py-3 text-sm font-bold text-slate-500 transition-all hover:bg-slate-200 dark:text-gray-400 dark:hover:bg-gray-700"
                >
                  Discard Changes
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="rounded-xl border-b-4 border-[#001d3d] bg-[#003566] px-8 py-3 text-sm font-bold text-white shadow-lg transition-all hover:bg-[#002a52] active:scale-95 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save All Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
