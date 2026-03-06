import React from "react";

interface TableLoaderProps {
  colSpan: number;
  message?: string;
}

export default function TableLoader({
  colSpan,
  message = "กำลังโหลดข้อมูล...",
}: TableLoaderProps) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-6 py-16 text-center">
        <div className="flex flex-col items-center justify-center gap-2">
          <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-blue-200 border-t-blue-600 dark:border-gray-600 dark:border-t-blue-400" />
          <p className="text-sm text-gray-500 dark:text-gray-400">{message}</p>
        </div>
      </td>
    </tr>
  );
}
