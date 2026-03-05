"use client";
import { CheckCircleIcon, UserIcon, LockIcon } from "@/icons";
import { useAuth } from "@/context/AuthContext";
import Image from "next/image";
import React, { useEffect, useState } from "react";

export default function SignInForm() {
  const { login } = useAuth();
  const [usernameOrEmail, setUsernameOrEmail] = useState("widely");
  const [password, setPassword] = useState("Widely123!");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState<string>("");

  useEffect(() => {
    fetch("http://localhost:5005/api/version")
      .then((res) => res.json())
      .then((data) => setVersion(data.version ?? data))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      await login(usernameOrEmail, password);
      setIsSuccess(true);
      setTimeout(() => {
        window.location.href = "/";
      }, 1500);
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      setError(
        axiosError.response?.data?.message ?? "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      {/* Logo */}
      <div className="text-center mb-10">
        <div className="inline-block bg-white p-4 rounded-3xl shadow-xl border border-slate-100 mb-6">
          <Image
            src="https://www.thepvimol.co.th/wp-content/uploads/2025/07/thepvimol-logo.png"
            alt="Thepvimol Logo"
            width={200}
            height={64}
            className="h-16 w-auto object-contain"
          />
        </div>
        <h1 className="text-3xl font-black text-slate-800 tracking-tight">
          Login to System
        </h1>
        <p className="text-slate-400 font-bold mt-2 uppercase text-[10px] tracking-[0.2em]">
          กรุณาระบุข้อมูลเพื่อเข้าใช้งาน
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-white p-8 md:p-12 rounded-[2.5rem] shadow-2xl shadow-blue-900/5 border border-slate-100 relative">
        {isSuccess ? (
          <div className="py-10 text-center">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircleIcon className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-black text-slate-800">
              เข้าสู่ระบบสำเร็จ
            </h3>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Error message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm font-bold">
                {error}
              </div>
            )}

            {/* Username or Email */}
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">
                Username or Email
              </label>
              <div className="relative">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400">
                  <UserIcon className="w-5 h-5" />
                </div>
                <input
                  required
                  type="text"
                  value={usernameOrEmail}
                  onChange={(e) => setUsernameOrEmail(e.target.value)}
                  placeholder="admin or admin@thepvimol.com"
                  className="w-full pl-14 pr-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 transition-all font-bold text-slate-700"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">
                Password
              </label>
              <div className="relative">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400">
                  <LockIcon className="w-5 h-5" />
                </div>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-14 pr-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 transition-all font-bold text-slate-700"
                />
              </div>
            </div>

            {/* Submit */}
            <button
              disabled={isLoading}
              type="submit"
              className="w-full flex items-center justify-center space-x-3 py-4 bg-brand-500 text-white rounded-2xl font-black text-lg shadow-xl hover:bg-brand-700 transition-all active:scale-95 disabled:opacity-70 border-b-4 border-brand-900 cursor-pointer"
            >
              {isLoading ? (
                <svg
                  className="animate-spin h-6 w-6"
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
                <span>เข้าสู่ระบบ</span>
              )}
            </button>
          </form>
        )}
      </div>

      {/* Version */}
      {version && (
        <p className="text-center text-xs text-slate-400 mt-4">v{version}</p>
      )}
    </div>
  );
}
