import React from "react";

interface PageLoaderProps {
  message?: string;
  minHeight?: string;
}

export default function PageLoader({
  message = "กำลังโหลดข้อมูล...",
  minHeight = "min-h-[400px]",
}: PageLoaderProps) {
  return (
    <div className={`flex ${minHeight} flex-col items-center justify-center gap-3`}>
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-blue-200 border-t-blue-600 dark:border-gray-600 dark:border-t-blue-400" />
      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
        {message}
      </p>
    </div>
  );
}
