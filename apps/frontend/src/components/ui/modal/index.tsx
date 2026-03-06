"use client";
import React, { useRef, useEffect } from "react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
  children: React.ReactNode;
  showCloseButton?: boolean;
  isFullscreen?: boolean;
  disableClickOutside?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  children,
  className,
  showCloseButton = true,
  isFullscreen = false,
  disableClickOutside = false,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (!disableClickOutside && event.key === "Escape") onClose();
    };
    if (isOpen) document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose, disableClickOutside]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "unset";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const contentClasses = isFullscreen
    ? "w-full h-full"
    : "relative w-full rounded-[20px] bg-white shadow-2xl dark:bg-gray-900 animate-in fade-in zoom-in-95 duration-200 border border-gray-100 dark:border-gray-800 overflow-hidden"; // เพิ่ม overflow-hidden และปรับ rounded ให้พอดี

  return (
    <div className="modal fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-6">
      {!isFullscreen && (
        <div
          className="fixed inset-0 h-full w-full bg-slate-900/60 backdrop-blur-sm transition-opacity"
          onClick={() => {
            if (!disableClickOutside) onClose();
          }}
        ></div>
      )}
      <div
        ref={modalRef}
        className={`${contentClasses} ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {showCloseButton && (
          <button
            onClick={onClose}
            className="menu-dropdown-badge-active absolute top-4 right-4 z-50 flex h-8 w-8 items-center justify-center rounded-full text-white shadow-sm ring-1 ring-white/30 backdrop-blur-md transition-all hover:scale-105 hover:bg-white/30" // ปรับปุ่มปิดให้เข้ากับ Header สีเข้ม
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
        <div>{children}</div>
      </div>
    </div>
  );
};
