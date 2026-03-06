import React from "react";
import { form } from "@/styles/inputForm";

interface ModalInputProps {
  label: string;
  icon?: React.ReactNode;
  type?: string;
  defaultValue?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  readOnly?: boolean;
}

const ModalInput: React.FC<ModalInputProps> = ({
  label,
  icon,
  type = "text",
  defaultValue,
  value,
  onChange,
  readOnly = false,
}) => (
  <div className={form.field}>
    <label className={form.label}>
      {label}
    </label>
    <div className="relative">
      {icon && (
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
          {icon}
        </div>
      )}
      <input
        type={type}
        {...(value !== undefined ? { value, onChange } : { defaultValue: defaultValue ?? "" })}
        readOnly={readOnly}
        className={`${form.input} ${icon ? "pl-11" : ""} ${readOnly ? "bg-slate-50 text-slate-400 cursor-not-allowed" : ""}`}
      />
    </div>
  </div>
);

export default ModalInput;
