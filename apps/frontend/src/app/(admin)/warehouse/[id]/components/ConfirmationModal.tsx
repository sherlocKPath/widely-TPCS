import React from "react";
import { Modal } from "@/components/ui/modal";
import { btn } from "@/styles/button";
import { AlertTriangle } from "lucide-react";

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
  variant?: "danger" | "warning";
}

export default function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Confirm Delete",
  cancelText = "Cancel",
  isLoading = false,
  variant = "danger",
}: ConfirmationModalProps) {
  if (!isOpen) return null;

  const isWarning = variant === "warning";
  const iconBgClass = isWarning ? "bg-yellow-100" : "bg-red-100";
  const iconTextClass = isWarning ? "text-yellow-600" : "text-red-600";
  const confirmBtnClass = isWarning ? (btn as any).warning : btn.danger;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={false}
      disableClickOutside={true}
      className="max-w-sm"
    >
      <div className="p-6">
        <h3 className={`mb-2 text-lg font-bold text-slate-800 dark:text-white`}>
          {title}
        </h3>
        <p className="text-sm text-slate-500 dark:text-gray-400">
          {message}
        </p>
        <div className="mt-6 flex space-x-3">
          <button
            type="button"
            disabled={isLoading}
            onClick={onClose}
            className={`${btn.base} ${btn.md} ${btn.secondary} w-full`}
          >
            {cancelText}
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className={`${btn.base} ${btn.md} ${confirmBtnClass} w-full`}
          >
            {isLoading ? "Processing..." : confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
}
