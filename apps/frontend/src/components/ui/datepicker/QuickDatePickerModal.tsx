"use client";

import React from "react";
import {
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    ChevronUp,
} from "lucide-react";
import {
    format,
    parse,
    addMonths,
    subMonths,
    addYears,
    subYears,
    isSameMonth,
    setMonth,
    startOfMonth,
    isAfter,
} from "date-fns";
import { th } from "date-fns/locale";
import { Modal } from "@/components/ui/modal";
import { Calendar } from "@/components/ui/calendar";

interface QuickDatePickerModalProps {
    value: string;
    onSelect: (value: string) => void;
    placeholder?: string;
    maxDate?: Date;
}

type View = "days" | "months";

const TH_MONTHS_SHORT = [
    "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
    "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
];

export default function QuickDatePickerModal({
    value,
    onSelect,
    placeholder = "เลือกวันที่",
    maxDate,
}: QuickDatePickerModalProps) {
    const [isOpen, setIsOpen] = React.useState(false);
    const [displayMonth, setDisplayMonth] = React.useState(() => new Date());
    const [view, setView] = React.useState<View>("days");

    const selectedDate = value
        ? parse(value, "yyyy-MM-dd", new Date())
        : undefined;

    const displayText = value
        ? format(selectedDate!, "d MMM yyyy", { locale: th })
        : placeholder;

    const handleOpen = () => {
        setDisplayMonth(selectedDate ?? new Date());
        setView("days");
        setIsOpen(true);
    };

    const handlePickMonth = (monthIdx: number) => {
        setDisplayMonth((m) => setMonth(m, monthIdx));
        setView("days");
    };

    const isMonthDisabled = (monthIdx: number, year: number) => {
        if (!maxDate) return false;
        return isAfter(new Date(year, monthIdx, 1), startOfMonth(maxDate));
    };

    const navBtnCls =
        "flex h-12 w-12 items-center justify-center rounded-md border border-gray-200 text-gray-700 transition active:bg-gray-200 disabled:opacity-30 disabled:pointer-events-none dark:border-gray-700 dark:text-gray-200 dark:active:bg-gray-800";

    const captionBtnCls =
        "flex items-center gap-1.5 rounded-md px-4 py-2 text-base font-bold text-gray-800 transition active:bg-gray-100 dark:text-white dark:active:bg-gray-800";

    const currentYear = displayMonth.getFullYear();
    const today = new Date();
    const selectedMonthIdx = selectedDate?.getMonth();
    const selectedYear = selectedDate?.getFullYear();

    return (
        <>
            <button
                type="button"
                onClick={handleOpen}
                className={`flex w-full min-w-0 flex-1 items-center gap-2 rounded border border-gray-300 bg-white px-3 py-2 text-left text-sm transition outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-900 ${value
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
                className="max-w-sm"
                showCloseButton={false}
            >
                {/* Header — selected date */}
                <div className="bg-black px-5 py-3 text-white">
                    <p className="text-xs font-medium uppercase tracking-wider opacity-80">
                        Selected Date
                    </p>
                    <p className="mt-1 text-lg font-bold">
                        {selectedDate
                            ? format(selectedDate, "d MMMM yyyy", { locale: th })
                            : "ยังไม่ได้เลือกวันที่"}
                    </p>
                </div>

                {/* Nav row */}
                {view === "days" ? (
                    <div className="flex items-center justify-between border-b border-gray-100 px-3 py-3 dark:border-gray-800">
                        <button
                            type="button"
                            onClick={() => setDisplayMonth((m) => subMonths(m, 1))}
                            className={navBtnCls}
                            aria-label="เดือนก่อนหน้า"
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setView("months")}
                            className={captionBtnCls}
                        >
                            {format(displayMonth, "MMMM yyyy", { locale: th })}
                            <ChevronDown className="h-4 w-4 opacity-60" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setDisplayMonth((m) => addMonths(m, 1))}
                            disabled={!!maxDate && isSameMonth(displayMonth, maxDate)}
                            className={navBtnCls}
                            aria-label="เดือนถัดไป"
                        >
                            <ChevronRight className="h-5 w-5" />
                        </button>
                    </div>
                ) : (
                    <div className="flex items-center justify-between border-b border-gray-100 px-3 py-3 dark:border-gray-800">
                        <button
                            type="button"
                            onClick={() => setDisplayMonth((m) => subYears(m, 1))}
                            className={navBtnCls}
                            aria-label="ปีก่อนหน้า"
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setView("days")}
                            className={captionBtnCls}
                        >
                            {format(displayMonth, "yyyy", { locale: th })}
                            <ChevronUp className="h-4 w-4 opacity-60" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setDisplayMonth((m) => addYears(m, 1))}
                            disabled={!!maxDate && currentYear >= maxDate.getFullYear()}
                            className={navBtnCls}
                            aria-label="ปีถัดไป"
                        >
                            <ChevronRight className="h-5 w-5" />
                        </button>
                    </div>
                )}

                {/* Body */}
                {view === "days" ? (
                    <div className="px-4 pb-4">
                        <Calendar
                            mode="single"
                            selected={selectedDate}
                            month={displayMonth}
                            onMonthChange={setDisplayMonth}
                            hideNavigation
                            classNames={{
                                month_caption: "hidden",
                                weekday: "text-muted-foreground w-12 font-normal text-sm",
                                day_button:
                                    "inline-flex items-center justify-center rounded-md text-base font-normal hover:bg-accent hover:text-accent-foreground active:bg-accent h-12 w-12 p-0 aria-selected:opacity-100",
                            }}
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
                ) : (
                    <div className="grid grid-cols-3 gap-2 p-4">
                        {TH_MONTHS_SHORT.map((monthLabel, idx) => {
                            const isSelected =
                                selectedMonthIdx === idx && selectedYear === currentYear;
                            const isCurrentMonth =
                                today.getMonth() === idx && today.getFullYear() === currentYear;
                            const isDisabled = isMonthDisabled(idx, currentYear);

                            const stateCls = isSelected
                                ? "border-brand-500 bg-brand-500 text-white"
                                : isCurrentMonth
                                    ? "border-brand-300 bg-brand-50 text-brand-700 dark:bg-brand-900/20 dark:text-brand-400"
                                    : "border-gray-200 text-gray-700 active:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:active:bg-gray-800";

                            return (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => handlePickMonth(idx)}
                                    disabled={isDisabled}
                                    className={`flex h-14 items-center justify-center rounded-md border text-base font-semibold transition disabled:opacity-30 disabled:pointer-events-none ${stateCls}`}
                                >
                                    {monthLabel}
                                </button>
                            );
                        })}
                    </div>
                )}
            </Modal>
        </>
    );
}
