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
}: ConfirmationModalProps) {
  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={false}
      className="max-w-md"
    >
      <div className="p-8">
        <div className="flex items-start">
          <div className="mx-auto flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
            <AlertTriangle
              className="h-6 w-6 text-red-600"
              aria-hidden="true"
            />
          </div>
          <div className="mt-0 ml-4 text-left">
            <h3 className="text-lg font-bold text-slate-800" id="modal-title">
              {title}
            </h3>
            <div className="mt-2">
              <p className="text-sm text-slate-500">{message}</p>
            </div>
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-3 bg-slate-50 px-8 py-4">
        <button
          type="button"
          disabled={isLoading}
          onClick={onClose}
          className={`${btn.base} ${btn.md} ${btn.secondary}`}
        >
          {cancelText}
        </button>
        <button
          type="button"
          disabled={isLoading}
          onClick={onConfirm}
          className={`${btn.base} ${btn.md} ${btn.danger}`}
        >
          {isLoading ? "Deleting..." : confirmText}
        </button>
      </div>
    </Modal>
  );
}
