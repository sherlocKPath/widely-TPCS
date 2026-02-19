"use client";

import React from "react";
import type { Toast } from "@/hooks/useToast";

interface ToastContainerProps {
  toasts: Toast[];
  onRemove?: (id: number) => void;
}

export function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`animate-in fade-in slide-in-from-top-2 duration-300 ease-out flex min-w-[280px] max-w-sm items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-lg backdrop-blur-sm
            ${
              toast.type === "success"
                ? "border-emerald-200 bg-white text-emerald-700 dark:border-emerald-700 dark:bg-gray-900 dark:text-emerald-400"
                : "border-red-200 bg-white text-red-700 dark:border-red-700 dark:bg-gray-900 dark:text-red-400"
            }`}
        >
          {/* Icon */}
          <span className="mt-0.5 shrink-0">
            {toast.type === "success" ? (
              <svg
                className="h-5 w-5 text-emerald-500 dark:text-emerald-400"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            ) : (
              <svg
                className="h-5 w-5 text-red-500 dark:text-red-400"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            )}
          </span>

          {/* Message */}
          <p className="flex-1 text-sm font-semibold">{toast.message}</p>

          {/* Close button */}
          {onRemove && (
            <button
              onClick={() => onRemove(toast.id)}
              className="ml-1 shrink-0 rounded-full p-0.5 opacity-60 transition-opacity hover:opacity-100"
              aria-label="ปิด"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
