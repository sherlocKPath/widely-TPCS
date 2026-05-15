"use client";
import { UserIcon, LockIcon } from "@/icons";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import Image from "next/image";
import React, { useEffect, useState } from "react";
import { CheckCircle2, LogIn, Smartphone, X, Download, AlertTriangle, Monitor } from "lucide-react";
import QRCode from "react-qr-code";
import { btn } from "@/styles/button";
import type { ActiveSessionInfo } from "@/types/auth";

export default function SignInForm() {
  const { login } = useAuth();
  const [usernameOrEmail, setUsernameOrEmail] = useState("widely");
  const [password, setPassword] = useState("Widely123!");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState<string>("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Session conflict state
  const [showSessionConflict, setShowSessionConflict] = useState(false);
  const [activeSessionInfo, setActiveSessionInfo] = useState<ActiveSessionInfo | null>(null);
  const [isForceLoading, setIsForceLoading] = useState(false);

  useEffect(() => {
    api
      .get<{ version?: string } | string>("/version")
      .then((res) => {
        const data = res.data;
        const v = typeof data === "string" ? data : data?.version;
        // Guard against misrouted responses (e.g. HTML from the SPA itself)
        if (typeof v === "string" && v.length > 0 && v.length <= 32) {
          setVersion(v);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const result = await login(usernameOrEmail, password);

      if (result?.hasActiveSession) {
        setActiveSessionInfo(result.activeSession);
        setShowSessionConflict(true);
        setIsLoading(false);
        return;
      }

      setIsSuccess(true);
      setTimeout(() => {
        window.location.href = "/";
      }, 1500);
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      setError(
        axiosError.response?.data?.message ??
          "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleForceLogin = async () => {
    setIsForceLoading(true);
    setError(null);

    try {
      await login(usernameOrEmail, password, true);
      setShowSessionConflict(false);
      setIsSuccess(true);
      setTimeout(() => {
        window.location.href = "/";
      }, 1500);
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      setError(
        axiosError.response?.data?.message ??
          "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้",
      );
      setShowSessionConflict(false);
    } finally {
      setIsForceLoading(false);
    }
  };

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString("th-TH", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const APP_APK_VERSION = "1.0.6";
  const apkPath = `/download/app-debug_v${APP_APK_VERSION}.apk`;
  const apkUrl = `${typeof window !== "undefined" ? window.location.origin : ""}${apkPath}`;

  return (
    <>
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="mb-10 text-center">
          <div className="mb-6 inline-block rounded-3xl border border-slate-100 bg-white p-4 shadow-xl">
            <Image
              src="https://www.thepvimol.co.th/wp-content/uploads/2025/07/thepvimol-logo.png"
              alt="Thepvimol Logo"
              width={200}
              height={64}
              className="h-16 w-auto object-contain"
            />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-slate-800">
            Login to System
          </h1>
          <p className="mt-2 text-[10px] font-bold text-slate-400 uppercase">
            กรุณาระบุข้อมูลเพื่อเข้าใช้งาน
          </p>
        </div>

        {/* Form Card */}
        <div className="relative rounded-[2.5rem] border border-slate-100 bg-white p-8 shadow-2xl shadow-blue-900/5 md:p-12">
          {isSuccess ? (
            <div className="py-10 text-center">
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 size={40} strokeWidth={3} />
              </div>
              <h3 className="text-2xl font-black text-slate-800">
                เข้าสู่ระบบสำเร็จ
              </h3>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Error message */}
              {error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                  {error}
                </div>
              )}

              {/* Username or Email */}
              <div className="space-y-2">
                <label className="ml-1 text-xs font-black tracking-widest text-slate-500">
                  Username
                </label>
                <div className="relative">
                  <div className="absolute top-1/2 left-5 -translate-y-1/2 text-slate-400">
                    <UserIcon className="h-5 w-5" />
                  </div>
                  <input
                    required
                    type="text"
                    value={usernameOrEmail}
                    onChange={(e) => setUsernameOrEmail(e.target.value)}
                    placeholder="Username or Email"
                    className="focus:ring-brand-500/10 focus:border-brand-500 w-full rounded-2xl border border-slate-200 bg-slate-50 py-4 pr-6 pl-14 font-bold text-slate-700 transition-all outline-none focus:ring-4"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <label className="ml-1 text-xs font-black tracking-widest text-slate-500">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute top-1/2 left-5 -translate-y-1/2 text-slate-400">
                    <LockIcon className="h-5 w-5" />
                  </div>
                  <input
                    required
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="focus:ring-brand-500/10 focus:border-brand-500 w-full rounded-2xl border border-slate-200 bg-slate-50 py-4 pr-6 pl-14 font-bold text-slate-700 transition-all outline-none focus:ring-4"
                  />
                </div>
              </div>

              {/* Submit */}
              <button
                disabled={isLoading}
                type="submit"
                className={`${btn.base} ${btn.lg} ${btn.primary} w-full py-4 text-lg`}
              >
                {isLoading ? (
                  <svg
                    className="h-6 w-6 animate-spin"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                ) : (
                  <>
                    <LogIn size={24} />
                    <span>เข้าสู่ระบบ</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        {/* Version & App Download */}
        <div className="mt-8 flex flex-col items-center justify-center space-y-4">
          <button
            onClick={() => setIsModalOpen(true)}
            type="button"
            className="flex items-center space-x-2 text-sm font-bold text-slate-500 hover:text-brand-600 transition-colors"
          >
            <Smartphone className="h-4 w-4" />
            <span>ดาวน์โหลดแอปพลิเคชัน (Android)</span>
          </button>

          {version && (
            <p className="text-xs text-slate-400">v{version}</p>
          )}
        </div>
      </div>

      {/* Session Conflict Modal */}
      {showSessionConflict && activeSessionInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-[2rem] bg-white p-8 shadow-2xl">
            <button
              onClick={() => setShowSessionConflict(false)}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
            >
              <X size={20} />
            </button>

            <div className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                <AlertTriangle size={28} />
              </div>
              <h3 className="mb-2 text-xl font-black text-slate-800">
                มีผู้ใช้กำลังใช้งานอยู่
              </h3>
              <p className="mb-5 text-xs font-medium text-slate-500">
                บัญชีนี้กำลังถูกใช้งานอยู่ในอุปกรณ์อื่น
              </p>

              {/* Session Info */}
              <div className="mb-6 space-y-2 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-left text-sm">
                <div className="flex items-start gap-2">
                  <Monitor size={16} className="mt-0.5 shrink-0 text-slate-400" />
                  <div>
                    <p className="font-bold text-slate-700">อุปกรณ์</p>
                    <p className="text-xs text-slate-500 break-all">
                      {activeSessionInfo.deviceInfo || "ไม่ทราบ"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <div className="mt-0.5 h-4 w-4 shrink-0 text-center text-xs font-bold text-slate-400">IP</div>
                  <div>
                    <p className="font-bold text-slate-700">IP Address</p>
                    <p className="text-xs text-slate-500">
                      {activeSessionInfo.ipAddress || "ไม่ทราบ"}
                    </p>
                  </div>
                </div>
                <div className="border-t border-slate-200 pt-2 text-xs text-slate-500">
                  <p>เข้าใช้เมื่อ: {formatDateTime(activeSessionInfo.createdAt)}</p>
                  <p>ใช้งานล่าสุด: {formatDateTime(activeSessionInfo.lastActivityAt)}</p>
                </div>
              </div>

              <p className="mb-4 text-xs text-red-500 font-medium">
                หากบังคับเข้าใช้งาน ผู้ใช้คนก่อนจะถูกนำออกจากระบบทันที
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowSessionConflict(false)}
                  className="flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 transition-all hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  onClick={handleForceLogin}
                  disabled={isForceLoading}
                  className="flex-1 rounded-2xl bg-amber-500 px-4 py-3 text-sm font-bold text-white shadow-lg transition-all hover:bg-amber-600 disabled:opacity-50"
                >
                  {isForceLoading ? "กำลังดำเนินการ..." : "บังคับเข้าใช้งาน"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR Code Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          {/* A simple animation for the modal popup */}
          <div className="relative w-full max-w-sm rounded-[2rem] bg-white p-8 shadow-2xl">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
            >
              <X size={20} />
            </button>

            <div className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <Smartphone size={28} />
              </div>
              <h3 className="mb-2 text-xl font-black text-slate-800">
                ดาวน์โหลดแอปพลิเคชัน
              </h3>
              <p className="mb-6 text-xs font-medium text-slate-500">
                สแกน QR Code เพื่อดาวน์โหลดไฟล์ APK หรือหากใช้งานบนมือถือสามารถคลิกปุ่มด้านล่าง
              </p>

              <div className="mx-auto mb-6 flex justify-center rounded-3xl border border-slate-100 bg-white p-4 shadow-[0_4_20px_rgba(0,0,0,0.05)]">
                <div style={{ height: "auto", margin: "0 auto", maxWidth: 160, width: "100%" }}>
                  <QRCode
                    size={200}
                    style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                    value={apkUrl}
                    viewBox={`0 0 200 200`}
                  />
                </div>
              </div>

              <a
                href={apkPath}
                download
                className="bg-slate-800 hover:bg-slate-900 flex w-full items-center justify-center space-x-2 rounded-2xl px-4 py-3.5 text-sm font-bold text-white shadow-lg transition-all active:scale-95"
              >
                <Download size={18} />
                <span>ดาวน์โหลด APK โดยตรง</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
