"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import { demoldService } from "@/services/demoldService";
import type { JobOrderLookupDto, PackSizeLookupDto } from "@/types/demold";

interface AddJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (job: {
    jobOrderId: string;
    jobNo: string;
    productCode: string;
    productShortName: string | null;
    packSizeId: string;
    packSizeAmount: number;
  }) => void;
  existingJobOrderIds: string[];
}

export default function AddJobModal({ isOpen, onClose, onConfirm, existingJobOrderIds }: AddJobModalProps) {
  const [search, setSearch] = useState("");
  const [jobOrders, setJobOrders] = useState<JobOrderLookupDto[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobOrderLookupDto | null>(null);
  const [packSizes, setPackSizes] = useState<PackSizeLookupDto[]>([]);
  const [selectedPackSize, setSelectedPackSize] = useState<PackSizeLookupDto | null>(null);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [isLoadingPacks, setIsLoadingPacks] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSearch("");
      setJobOrders([]);
      setSelectedJob(null);
      setPackSizes([]);
      setSelectedPackSize(null);
    }
  }, [isOpen]);

  const handleSearchJobs = async () => {
    try {
      setIsLoadingJobs(true);
      const res = await demoldService.lookupJobOrders(search || undefined);
      if (res.data.success && res.data.data) {
        setJobOrders(res.data.data.filter((j) => !existingJobOrderIds.includes(j.id)));
      }
    } catch {
      setJobOrders([]);
    } finally {
      setIsLoadingJobs(false);
    }
  };

  const handleSelectJob = async (job: JobOrderLookupDto) => {
    setSelectedJob(job);
    setSelectedPackSize(null);
    try {
      setIsLoadingPacks(true);
      const res = await demoldService.lookupPackSizes(job.productCode);
      if (res.data.success && res.data.data) {
        setPackSizes(res.data.data);
        if (res.data.data.length === 1) {
          setSelectedPackSize(res.data.data[0]);
        }
      }
    } catch {
      setPackSizes([]);
    } finally {
      setIsLoadingPacks(false);
    }
  };

  const handleConfirm = () => {
    if (!selectedJob || !selectedPackSize) return;
    onConfirm({
      jobOrderId: selectedJob.id,
      jobNo: selectedJob.jobNo,
      productCode: selectedJob.productCode,
      productShortName: selectedJob.productShortName,
      packSizeId: selectedPackSize.id,
      packSizeAmount: selectedPackSize.amount,
    });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-lg">
      <div className="bg-brand-600 p-6 text-white">
        <div className="flex items-center gap-3">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          <h3 className="text-lg font-bold">เพิ่ม Job</h3>
        </div>
      </div>
      <div className="space-y-5 p-6">
        {/* Search */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">ค้นหา Job No. / รหัสสินค้า</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearchJobs()}
              placeholder="เช่น 104/0868"
              className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
            <button
              type="button"
              onClick={handleSearchJobs}
              disabled={isLoadingJobs}
              className="bg-brand-500 hover:bg-brand-600 shrink-0 rounded-xl px-5 py-3 text-sm font-bold text-white transition active:scale-95 disabled:opacity-50"
            >
              {isLoadingJobs ? "..." : "ค้นหา"}
            </button>
          </div>
        </div>

        {/* Job list */}
        {jobOrders.length > 0 && (
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-gray-200 p-2 dark:border-gray-700">
            {jobOrders.map((job) => (
              <button
                key={job.id}
                type="button"
                onClick={() => handleSelectJob(job)}
                className={`w-full rounded-lg px-4 py-3 text-left text-sm transition ${selectedJob?.id === job.id ? "bg-brand-50 border-brand-300 border font-bold text-brand-700 dark:bg-brand-900/20 dark:text-brand-400" : "hover:bg-gray-50 dark:hover:bg-gray-800"}`}
              >
                <span className="font-bold text-blue-700 dark:text-blue-400">{job.jobNo}</span>
                <span className="ml-2 text-gray-500 dark:text-gray-400">{job.productShortName ?? job.productCode}</span>
              </button>
            ))}
          </div>
        )}

        {/* Selected job info */}
        {selectedJob && (
          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
            <div className="text-xs font-bold uppercase text-blue-600 dark:text-blue-400">Job ที่เลือก</div>
            <div className="mt-1 text-sm font-bold text-gray-800 dark:text-gray-200">
              {selectedJob.jobNo} — {selectedJob.productShortName ?? selectedJob.productCode}
            </div>
          </div>
        )}

        {/* Pack size selection */}
        {selectedJob && !isLoadingPacks && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Pack Size</label>
            {packSizes.length > 0 ? (
              <select
                value={selectedPackSize?.id ?? ""}
                onChange={(e) => {
                  const ps = packSizes.find((p) => p.id === e.target.value);
                  setSelectedPackSize(ps ?? null);
                }}
                className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              >
                <option value="">เลือก Pack Size</option>
                {packSizes.map((ps) => (
                  <option key={ps.id} value={ps.id}>
                    {ps.packSizeCode ?? "Default"} — บรรจุ {ps.amount} ชิ้น
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-xs text-amber-600 dark:text-amber-400">ไม่พบ Pack Size สำหรับสินค้านี้</p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-bold text-gray-600 transition hover:bg-gray-50 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selectedJob || !selectedPackSize}
            className="bg-brand-500 hover:bg-brand-600 flex-1 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md transition active:scale-95 disabled:opacity-50"
          >
            ยืนยันเพิ่ม Job
          </button>
        </div>
      </div>
    </Modal>
  );
}
