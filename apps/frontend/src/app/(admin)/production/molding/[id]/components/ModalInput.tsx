import React from "react";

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
  <div className="space-y-1">
    <label className="ml-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
      {label}
    </label>
    <div className="relative">
      {icon && (
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300">
          {icon}
        </div>
      )}
      <input
        type={type}
        defaultValue={defaultValue}
        className={`w-full ${icon ? "pl-11" : "px-5"} rounded-2xl border border-slate-200 bg-slate-50 py-3.5 text-sm font-bold text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10`}
      />
    </div>
  </div>
);

export default ModalInput;
