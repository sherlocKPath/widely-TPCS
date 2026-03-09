import React from "react";

interface InlineLoaderProps {
  message?: string;
}

export default function InlineLoader({
  message = "Loading...",
}: InlineLoaderProps) {
  return (
    <div className="flex items-center justify-center gap-2 p-2">
      <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600 dark:border-gray-600 dark:border-t-blue-400" />
      <span className="text-xs text-slate-400">{message}</span>
    </div>
  );
}
