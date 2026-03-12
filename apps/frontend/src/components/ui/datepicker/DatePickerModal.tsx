"use client";

import React from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { format, parse, addMonths, subMonths, isSameMonth, isAfter, startOfDay } from "date-fns";
import { th } from "date-fns/locale";
import { Modal } from "@/components/ui/modal";
import { Calendar } from "@/components/ui/calendar";

interface DatePickerModalProps {
  value: string; // "YYYY-MM-DD" or ""
  onSelect: (value: string) => void;
  placeholder?: string;
  maxDate?: Date;
}

export default function DatePickerModal({
  value,
  onSelect,
  placeholder = "เลือกวันที่",
  maxDate,
}: DatePickerModalProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [displayMonth, setDisplayMonth] = React.useState(() => new Date());

  const selectedDate = value
    ? parse(value, "yyyy-MM-dd", new Date())
    : undefined;

  const displayText = value
    ? format(selectedDate!, "d MMM yyyy", { locale: th })
    : placeholder;

  // เปิด modal แล้ว sync เดือนที่แสดงกับวันที่เลือก
  const handleOpen = () => {
    setDisplayMonth(selectedDate ?? new Date());
    setIsOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={`flex w-full min-w-0 flex-1 items-center gap-2 rounded border border-gray-300 bg-white px-3 py-2 text-left text-sm transition outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-900 ${
          value
            ? "font-semibold text-gray-800 dark:text-white"
            : "text-gray-400"
        }`}
      >
        <CalendarIcon className="h-4 w-4 shrink-0 opacity-50" />
        <span className="truncate">{displayText}</span>
      </button>

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        className="max-w-xs"
        showCloseButton={false}
      >
        {/* Header */}
        <div className="bg-brand-500 px-5 py-3 text-white">
          <p className="text-xs font-medium uppercase tracking-wider opacity-80">
            Selected Date
          </p>
          <p className="mt-1 text-lg font-bold">
            {selectedDate
              ? format(selectedDate, "d MMMM yyyy", { locale: th })
              : "ยังไม่ได้เลือกวันที่"}
          </p>
        </div>

        {/* Custom Nav Row */}
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-800">
          <button
            type="button"
            onClick={() => setDisplayMonth((m) => subMonths(m, 1))}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 transition hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold text-gray-800 dark:text-white">
            {format(displayMonth, "MMMM yyyy", { locale: th })}
          </span>
          <button
            type="button"
            onClick={() => setDisplayMonth((m) => addMonths(m, 1))}
            disabled={!!maxDate && isSameMonth(displayMonth, maxDate)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 transition hover:bg-gray-100 disabled:opacity-30 disabled:pointer-events-none dark:border-gray-700 dark:hover:bg-gray-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Calendar (hide built-in nav) */}
        <div className="px-4 pb-4">
          <Calendar
            mode="single"
            selected={selectedDate}
            month={displayMonth}
            onMonthChange={setDisplayMonth}
            hideNavigation
            classNames={{ month_caption: "hidden" }}
            {...(maxDate && {
              endMonth: maxDate,
              disabled: { after: maxDate },
            })}
            onSelect={(date) => {
              onSelect(date ? format(date, "yyyy-MM-dd") : "");
              setIsOpen(false);
            }}
          />
        </div>
      </Modal>
    </>
  );
}
