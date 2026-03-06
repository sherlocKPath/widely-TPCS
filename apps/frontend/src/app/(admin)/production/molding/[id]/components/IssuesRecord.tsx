import React from "react";
import { AlertTriangle } from "lucide-react";
import type { ProductionRecordItem } from "@/types/molding";

interface MoldingIssuesRecordProps {
  idx: number;
  rec: ProductionRecordItem;
  QC_FLAGS: { key: keyof ProductionRecordItem; label: string }[];
}

interface QCBadgeProps {
  label: string;
  checked: boolean;
}

const QCBadge: React.FC<QCBadgeProps> = ({ label, checked }) => (
  <div
    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-[11px] font-bold ${
      checked
        ? "border-red-200 bg-red-50 text-red-700"
        : "border-slate-100 bg-slate-50 text-slate-400"
    }`}
  >
    <span>{label}</span>
    {checked && <div className="h-2 w-2 rounded-full bg-red-500 shadow-sm shadow-red-200"></div>}
  </div>
);

export default function IssuesRecord({ idx, rec, QC_FLAGS }: MoldingIssuesRecordProps) {
  return (
    <tr>
      <td
        colSpan={10}
        className="px-10 py-6 bg-slate-50/80 border-y border-indigo-100"
      >
        <div className="animate-in slide-in-from-top-2 duration-300">
          <div className="space-y-4">
            <h4 className="text-xs font-black text-indigo-700 uppercase flex items-center">
              <AlertTriangle size={14} className="mr-2" />
              ปัญหาที่พบระหว่างกระบวนการ (QC Check) ของม้วน #{idx + 1}
            </h4>

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
              {QC_FLAGS.map((flag) => (
                <QCBadge
                  key={flag.key}
                  label={flag.label}
                  checked={!!rec[flag.key as keyof ProductionRecordItem]}
                />
              ))}
            </div>
          </div>
        </div>
      </td>
    </tr>
  );
}
