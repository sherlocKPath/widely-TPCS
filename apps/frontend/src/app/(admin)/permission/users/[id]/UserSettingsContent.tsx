"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  UserCircleIcon,
  LockIcon,
  EnvelopeIcon,
  EyeIcon,
  EyeCloseIcon,
} from "@/icons";
import { userService } from "@/services/userService";
import PageLoader from "@/components/ui/PageLoader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Info } from "lucide-react";
import type { UserDetail, UpdateUserRequest, RoleOption } from "@/types/user";
import { btn } from "@/styles/button"; // Import button styles
import { form } from "@/styles/inputForm"; // Import form styles
import { usePermission } from "@/hooks/usePermission";
import { 
  validatePassword, 
  validateFullName, 
  validateEmail 
} from "@/lib/validationForm";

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
  const { canEdit } = usePermission("/permission/users");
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
        userService.getById(userId),
        userService.getRoleOptions(),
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

  // const handleDiscardChanges = () => {
  //   if (!user) return;
  //   if (activeTab === "profile") {
  //     setFormEmail(user.email || "");
  //     setFormRoleCode(user.roleCode);
  //     setFormFname(user.fname || "");
  //     setFormLname(user.lname || "");
  //     setFormPhone(user.phone || "");
  //     setFormIsActive(user.isActive);
  //   } else {
  //     setNewPassword("");
  //     setConfirmPassword("");
  //   }
  //   setSaveMessage(null);
  // };

  const handleDiscardChanges = () => {
    router.push("/permission/users");
  };

  const handleSave = async () => {
    setSaveMessage(null);

    if (activeTab === "profile") {
      // Validate required fields
      const fnameErr = validateFullName(formFname, "ชื่อ (First Name)");
      if (fnameErr) {
        setSaveMessage({ type: "error", text: fnameErr });
        return;
      }

      const lnameErr = validateFullName(formLname, "นามสกุล (Last Name)");
      if (lnameErr) {
        setSaveMessage({ type: "error", text: lnameErr });
        return;
      }

      const emailErr = validateEmail(formEmail);
      if (emailErr) {
        setSaveMessage({ type: "error", text: emailErr });
        return;
      }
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
        const res = await userService.update(userId, payload);

        if (res.data.success) {
          setSaveMessage({ type: "success", text: "บันทึกข้อมูลสำเร็จ" });
          // loadData(); // ไม่ต้องโหลดข้อมูลใหม่ เพราะเราจะเปลี่ยนหน้า
          setTimeout(() => {
            setSaveMessage(null);
            if (window.history.length > 1) {
              router.back();
            } else {
              router.push("/permission/users");
            }
          }, 1000); // รอ 1 วินาทีให้ user เห็นข้อความ success ก่อนเปลี่ยนหน้า
        }
      } catch {
        setSaveMessage({ type: "error", text: "เกิดข้อผิดพลาดในการบันทึก" });
      } finally {
        setSaving(false);
      }
    } else {
      // Password tab
      const passwordErr = validatePassword(newPassword);
      if (passwordErr) {
        setSaveMessage({ type: "error", text: passwordErr });
        return;
      }

      if (newPassword !== confirmPassword) {
        setSaveMessage({ type: "error", text: "รหัสผ่านไม่ตรงกัน" });
        return;
      }
      try {
        setSaving(true);
        const res = await userService.changePassword(userId, newPassword);

        if (res.data.success) {
          setSaveMessage({ type: "success", text: "เปลี่ยนรหัสผ่านสำเร็จ" });
          setNewPassword("");
          setConfirmPassword("");
          setTimeout(() => {
            setSaveMessage(null);
            if (window.history.length > 1) {
              router.back();
            } else {
              router.push("/permission/users");
            }
          }, 1000);
        }
      } catch {
        setSaveMessage({
          type: "error",
          text: "เกิดข้อผิดพลาดในการเปลี่ยนรหัสผ่าน",
        });
      } finally {
        setSaving(false);
      }
    }
  };

  if (loading) {
    return <PageLoader />;
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400">
        User not found
      </div>
    );
  }

  const avatarInitial = (user.fname || user.username || "U")
    .charAt(0)
    .toUpperCase();
  const fullName =
    [user.fname, user.lname].filter(Boolean).join(" ") || user.username || "-";

  return (
    <div className="p-4 md:p-6 ">
      {/* Header */}
      <div className="mb-6 flex flex-col items-center justify-between gap-4 px-0 pt-2 md:flex-row">
        <div className="flex items-center space-x-4">
          {/* ลบปุ่ม < กลมๆ ออกตามที่ขอ */}
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-blue-600">
                {activeTab === "profile" ? <UserCircleIcon /> : <LockIcon />}
              </span>
              <h1 className="text-2xl font-black tracking-tight text-slate-800 uppercase dark:text-white">
                {activeTab === "profile" ? "Profile" : "Change Password"}
              </h1>
            </div>
            {/* <p className="text-sm font-bold text-slate-500 dark:text-gray-400">
              {activeTab === "profile"
                ? "แก้ไขข้อมูลส่วนตัวและบทบาทของผู้ใช้"
                : "เปลี่ยนรหัสผ่านผู้ใช้"}
            </p> */}
          </div>
        </div>
        {/* <button
          onClick={() => router.push("/permission/users")}
          className={`${btn.base} ${btn.md} ${btn.secondary} uppercase`}
        >
          <ChevronLeftIcon />
          <span>BACK TO LIST</span>
        </button> */}
      </div>

      {/* Main Layout: 2-column */}
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Left Sidebar */}
        <div className="w-full lg:w-72">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900">
            {/* Profile identity */}
            <div className="from-brand-900 flex flex-col items-center bg-linear-to-b to-[#003566] px-6 pt-8 pb-6 text-white">
              <div className="menu-dropdown-badge-active mb-3 flex h-20 w-20 items-center justify-center rounded-full text-3xl font-black">
                {avatarInitial}
              </div>
              <h3 className="text-lg font-bold">{fullName}</h3>
              <span
                className={`mt-2 rounded-lg border px-3 py-1 text-[10px] font-black tracking-wider uppercase ${getRoleBadgeColor(user.roleCode)}`}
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
                className={`mb-2 flex w-full items-center space-x-3 rounded-xl px-4 py-3 text-sm font-bold transition-all ${activeTab === "profile"
                  ? "text-brand-500 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-400"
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
                className={`flex w-full items-center space-x-3 rounded-xl px-4 py-3 text-sm font-bold transition-all ${activeTab === "password"
                  ? "text-brand-500 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-400"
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
                  <div className={form.field}>
                    <Label className={form.label}>อีเมล</Label>
                    <div className="relative">
                      <span className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400">
                        <EnvelopeIcon />
                      </span>
                      <Input
                        type="email"
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        placeholder="ระบุอีเมล"
                        className={`${form.input} pr-5 pl-12`}
                      />
                    </div>
                  </div>
                  <div className={form.field}>
                    <Label className={form.label}>บทบาท *</Label>
                    <div className="relative">
                      <span className="absolute top-1/2 left-4 z-10 -translate-y-1/2 text-slate-400">
                        <LockIcon />
                      </span>
                      <Select
                        value={formRoleCode}
                        onValueChange={(val) => setFormRoleCode(val)}
                      >
                        <SelectTrigger className={`${form.select} pl-12`}>
                          <SelectValue placeholder="เลือกบทบาท" />
                        </SelectTrigger>
                        <SelectContent position="popper" side="bottom">
                          {roles.map((r) => (
                            <SelectItem key={r.code} value={r.code}>
                              {r.description || r.code}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Personal Information */}
                <div className="mb-8">
                  <h4 className="mb-4 text-[11px] font-black tracking-widest text-slate-400 uppercase">
                    Personal Information
                  </h4>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className={form.field}>
                      <Label className={form.label}>ชื่อ *</Label>
                      <Input
                        type="text"
                        value={formFname}
                        onChange={(e) => setFormFname(e.target.value)}
                        placeholder="ระบุชื่อ"
                        className={form.input}
                      />
                    </div>
                    <div className={form.field}>
                      <Label className={form.label}>นามสกุล *</Label>
                      <Input
                        type="text"
                        value={formLname}
                        onChange={(e) => setFormLname(e.target.value)}
                        placeholder="ระบุนามสกุล"
                        className={form.input}
                      />
                    </div>
                    <div className={form.field}>
                      <Label className={form.label}>เบอร์โทรศัพท์</Label>
                      <Input
                        type="text"
                        value={formPhone}
                        onChange={(e) => setFormPhone(e.target.value)}
                        placeholder="ระบุเบอร์โทร"
                        className={form.input}
                      />
                    </div>
                  </div>
                </div>

                {/* Account Visibility (New Toggle Style) */}
                <div>
                  <h4 className="mb-4 text-[11px] font-black tracking-widest text-slate-400 uppercase">
                    Account Visibility
                  </h4>
                  <div
                    onClick={() => setFormIsActive(!formIsActive)}
                    className={`flex cursor-pointer items-center justify-between rounded-2xl border px-6 py-4 transition-all ${formIsActive
                      ? "border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-900/20"
                      : "border-slate-200 bg-slate-50 dark:border-gray-700 dark:bg-gray-800"
                      }`}
                  >
                    <div>
                      <p
                        className={`text-sm font-bold ${formIsActive ? "text-emerald-700" : "text-slate-700 dark:text-gray-200"}`}
                      >
                        {formIsActive ? "Active" : "Inactive"}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formIsActive
                          ? "ผู้ใช้สามารถเข้าสู่ระบบได้"
                          : "ผู้ใช้ถูกปิดการใช้งาน"}
                      </p>
                    </div>
                    <div
                      className={`relative h-7 w-12 rounded-full transition-colors ${formIsActive
                        ? "bg-emerald-500"
                        : "bg-slate-300 dark:bg-gray-600"
                        }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow-md transition-transform ${formIsActive ? "translate-x-5" : "translate-x-0"
                          }`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Password Tab */
              <div className="p-8">
                <div className="max-w-md space-y-6">
                  <div className={form.field}>
                    <Label className={form.label}>รหัสผ่านใหม่</Label>
                    <div className="relative">
                      <span className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400">
                        <LockIcon />
                      </span>
                      <Input
                        type={showNewPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="ระบุรหัสผ่านใหม่"
                        className={`${form.input} pr-12 pl-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute top-1/2 right-4 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showNewPassword ? <EyeCloseIcon /> : <EyeIcon />}
                      </button>
                    </div>
                  </div>
                  <div className="mt-1.5 flex items-start gap-1.5 text-blue-500 dark:text-blue-400">
                    <Info className="mt-0.5 h-4 w-4 shrink-0" />
                    <span className="text-[11px] font-medium sm:text-xs">
                      ความยาวอย่างน้อย 8 ตัวอักษร และต้องประกอบด้วยตัวพิมพ์ใหญ่ พิมพ์เล็ก ตัวเลข และอักขระพิเศษ (@$!%*?&) อย่างละ 1 ตัว
                    </span>
                  </div>
                  <div className={form.field}>
                    <Label className={form.label}>ยืนยันรหัสผ่านใหม่</Label>
                    <div className="relative">
                      <span className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400">
                        <LockIcon />
                      </span>
                      <Input
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="ยืนยันรหัสผ่านใหม่"
                        className={`${form.input} pr-12 pl-12`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        className="absolute top-1/2 right-4 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showConfirmPassword ? <EyeCloseIcon /> : <EyeIcon />}
                      </button>
                    </div>
                  </div>
                  {newPassword &&
                    confirmPassword &&
                    newPassword !== confirmPassword && (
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
                    className={`text-sm font-bold ${saveMessage.type === "success"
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
                  className={`${btn.base} ${btn.md} ${btn.secondary}`} // ใช้ btn styles
                >
                  ยกเลิก
                </button>
                {canEdit && (
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className={`${btn.base} ${btn.md} ${btn.primary}`}
                  >
                    {saving ? "กำลังบันทึก..." : "บันทึกและออก"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
