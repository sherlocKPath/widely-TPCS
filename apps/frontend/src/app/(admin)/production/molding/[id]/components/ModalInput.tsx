import React from "react";
import { form } from "@/styles/inputForm";

interface ModalInputProps {
  label: string;
  icon?: React.ReactNode;
  type?: string;
  defaultValue?: string;
}

const ModalInput: React.FC<ModalInputProps> = ({
  label,
  icon,
  type = "text",
  defaultValue = "",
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
        defaultValue={defaultValue}
        className={`${form.input} ${icon ? "pl-11" : ""}`}
      />
    </div>
  </div>
);

export default ModalInput;
