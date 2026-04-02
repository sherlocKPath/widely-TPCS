"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import { Clock, Check, X, Timer } from "lucide-react";
import { cn } from "@/lib/utils";

const HOURS = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, "0"));

interface TimePickerModalProps {
  value: string;
  onChange: (val: string) => void;
  className?: string;
  placeholder?: string;
}

export const TimePickerModal: React.FC<TimePickerModalProps> = ({
  value,
  onChange,
  className,
  placeholder = "ระบุเวลา",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [tempHH, setTempHH] = useState("00");
  const [tempMM, setTempMM] = useState("00");

  useEffect(() => {
    if (isOpen) {
      const parts = (value || "00:00").split(":");
      const h = parts[0] || "00";
      const m = parts[1] || "00";
      
      setTempHH(h);
      setTempMM(m);
      
      // Scroll to current values
      setTimeout(() => {
        document.getElementById(`hour-${h}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
        document.getElementById(`minute-${m}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 100);
    }
  }, [isOpen, value]);

  const handleConfirm = () => {
    onChange(`${tempHH}:${tempMM}`);
    setIsOpen(false);
  };

  const handleNow = () => {
    const now = new Date();
    const h = now.getHours().toString().padStart(2, "0");
    const m = now.getMinutes().toString().padStart(2, "0");
    setTempHH(h);
    setTempMM(m);
    
    document.getElementById(`hour-${h}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    document.getElementById(`minute-${m}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={cn(
          "group flex h-[42px] w-full cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-4 transition-all hover:border-brand-300 hover:ring-4 hover:ring-brand-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white",
          className
        )}
      >
        <div className="flex items-center space-x-3">
          <Clock className="h-[18px] w-[18px] text-slate-400 transition-colors group-hover:text-brand-500" />
          <span className={cn(
            "text-sm font-bold tracking-tight",
            value ? "text-slate-900 dark:text-white" : "text-slate-400"
          )}>
            {value || placeholder}
          </span>
        </div>
        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition-colors group-hover:bg-brand-50 group-hover:text-brand-500">
          <Timer className="h-3 w-3" />
        </div>
      </button>

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        showCloseButton={false}
        disableClickOutside={true}
        className="max-w-[320px] p-0"
      >
        {/* Header */}
        <div className="flex h-14 items-center justify-between border-b border-slate-100 bg-slate-50/50 px-5 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex items-center space-x-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-100 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400">
              <Clock className="h-4.5 w-4.5" />
            </div>
            <span className="text-base font-black tracking-tight text-slate-800 uppercase dark:text-white">
              ระบุเวลา
            </span>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex border-b border-slate-100 p-4 dark:border-slate-800">
          {/* Hours */}
          <div className="flex-1">
            <div className="mb-2 text-center text-[10px] font-black uppercase tracking-widest text-slate-400">Hours</div>
            <div className="no-scrollbar h-[220px] overflow-y-auto space-y-1 rounded-xl bg-slate-50/50 p-1 dark:bg-slate-900/30">
              {HOURS.map((h) => (
                <button
                  key={h}
                  id={`hour-${h}`}
                  onClick={() => setTempHH(h)}
                  className={cn(
                    "flex w-full items-center justify-center rounded-lg px-3 py-2 text-sm font-bold transition-all",
                    tempHH === h 
                      ? "bg-brand-500 text-white shadow-lg scale-105" 
                      : "text-slate-600 hover:bg-white hover:text-brand-600 dark:text-slate-400 dark:hover:bg-slate-800"
                  )}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center px-2 text-slate-300 dark:text-slate-700">
            <div className="h-1 w-1 rounded-full bg-current mb-4" />
          </div>

          {/* Minutes */}
          <div className="flex-1">
            <div className="mb-2 text-center text-[10px] font-black uppercase tracking-widest text-slate-400">Minutes</div>
            <div className="no-scrollbar h-[220px] overflow-y-auto space-y-1 rounded-xl bg-slate-50/50 p-1 dark:bg-slate-900/30">
              {MINUTES.map((m) => (
                <button
                  key={m}
                  id={`minute-${m}`}
                  onClick={() => setTempMM(m)}
                  className={cn(
                    "flex w-full items-center justify-center rounded-lg px-3 py-2 text-sm font-bold transition-all",
                    tempMM === m 
                      ? "bg-brand-500 text-white shadow-lg scale-105" 
                      : "text-slate-600 hover:bg-white hover:text-brand-600 dark:text-slate-400 dark:hover:bg-slate-800"
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="grid grid-cols-3 gap-2 bg-slate-50/50 p-4 dark:bg-slate-900/50">
          <button
            onClick={() => {
              onChange("");
              setIsOpen(false);
            }}
            className="flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-400 transition-all hover:bg-red-50 hover:text-red-600 dark:border-slate-800 dark:bg-slate-800"
          >
            ล้าง
          </button>
          
          <button
            onClick={handleNow}
            className="flex h-10 items-center justify-center rounded-xl bg-slate-200 text-xs font-bold text-slate-600 transition-all hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-300"
          >
            ปัจจุบัน
          </button>

          <button
            onClick={handleConfirm}
            className="flex h-10 items-center justify-center space-x-2 rounded-xl bg-brand-500 text-xs font-black text-white shadow-lg shadow-brand-500/20 transition-all hover:bg-brand-600 hover:scale-105 active:scale-95"
          >
            <Check size={16} />
            <span>ตกลง</span>
          </button>
        </div>
      </Modal>
    </>
  );
};
