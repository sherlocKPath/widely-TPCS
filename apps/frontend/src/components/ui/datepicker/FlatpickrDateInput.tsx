"use client";

import React from "react";

interface FlatpickrDateInputProps {
  name: string;
  value: string; // YYYY-MM-DD หรือ ""
  onChange: (name: string, value: string) => void;
  placeholder?: string;
  minDate?: string; // YYYY-MM-DD
  maxDate?: string; // YYYY-MM-DD
}

/**
 * NativeDateInput — ใช้ native <input type="date"> ของ browser
 * ได้ segment-style UI (mm/dd/yyyy highlight ทีละส่วน) และ calendar popup ในตัว
 * ชื่อ export ยังคงเป็น FlatpickrDateInput เพื่อไม่ให้ต้องแก้ import ที่ใช้งาน
 */
export default function FlatpickrDateInput({
  name,
  value,
  onChange,
  minDate,
  maxDate,
}: FlatpickrDateInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(name, e.target.value); // value เป็น "YYYY-MM-DD" หรือ ""
  };

  return (
    <input
      type="date"
      name={name}
      value={value}
      onChange={handleChange}
      min={minDate}
      max={maxDate}
      className="
        w-full min-w-0 flex-1
        rounded border border-gray-300 bg-white
        px-2 py-2 text-sm
        text-gray-800 dark:text-white
        dark:border-gray-700 dark:bg-gray-900
        outline-none
        focus:border-blue-500 focus:ring-1 focus:ring-blue-500
        transition
      "
    />
  );
}
