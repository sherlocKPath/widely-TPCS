"use client";

import React from "react";
import { Modal } from "@/components/ui/modal";

export interface ExceededDemoldJobBreakdown {
  date: string; // ISO YYYY-MM-DD
  pieces: number;
  isCurrent: boolean;
}

export interface ExceededDemoldJob {
  jobNo: string;
  demoldTotal: number;
  limit: number;
  overAmount: number;
  hasCutting: boolean;
  breakdown: ExceededDemoldJobBreakdown[];
}

const formatShortDate = (iso: string): string => {
  const parts = iso.split("-");
  return parts.length >= 3 ? `${parts[2]}/${parts[1]}` : iso;
};

interface DemoldExceedModalProps {
  isOpen: boolean;
  onClose: () => void;
  exceededJobs: ExceededDemoldJob[];
}

export default function DemoldExceedModal({
  isOpen,
  onClose,
  exceededJobs,
}: DemoldExceedModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-lg" showCloseButton={false}>
      <div className="p-6">
        {/* Icon + Title */}
        <div className="mb-4 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-900/20">
            <svg
              className="h-6 w-6 text-amber-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-gray-800 dark:text-white/90">
            ไม่สามารถบันทึกได้
          </h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            ค่าบันทึกรวม (แกะ) เกินค่า Limit VAC ในรายการต่อไปนี้
          </p>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-white/[0.05]">
              <tr>
                <th className="px-3 py-2.5 text-left text-xs font-bold text-gray-600 dark:text-gray-300">
                  Job No.
                </th>
                <th className="px-3 py-2.5 text-right text-xs font-bold text-gray-600 dark:text-gray-300">
                  ค่าแกะ (ชิ้น)
                </th>
                <th className="px-3 py-2.5 text-right text-xs font-bold text-gray-600 dark:text-gray-300">
                  Limit (VAC)
                </th>
                <th className="px-3 py-2.5 text-right text-xs font-bold text-red-500">
                  เกิน
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {exceededJobs.map((job, idx) => (
                <tr key={idx} className="align-top">
                  <td className="px-3 py-2.5 font-medium text-gray-800 dark:text-gray-200">
                    <div>{job.jobNo}</div>
                    <div className="text-[10px] text-gray-400">
                      {job.hasCutting ? "VAC x ชิ้น/เฟรม" : "VAC"}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="font-bold text-gray-700 dark:text-gray-300">
                      {job.demoldTotal.toLocaleString()}
                    </div>
                    {job.breakdown.length > 0 && (
                      <div className="mt-1 space-y-0.5 text-[10px] font-normal text-gray-400 dark:text-gray-500">
                        {job.breakdown.map((d, i) => (
                          <div key={i}>
                            {formatShortDate(d.date)}: {d.pieces.toLocaleString()}
                            {d.isCurrent && (
                              <span className="ml-1 font-semibold text-amber-500">
                                (ครั้งนี้)
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right text-gray-500 dark:text-gray-400">
                    {job.limit.toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-right font-bold text-red-500">
                    +{job.overAmount.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Button */}
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-amber-500 px-8 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-amber-600 active:scale-95 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2"
          >
            ปิด
          </button>
        </div>
      </div>
    </Modal>
  );
}
