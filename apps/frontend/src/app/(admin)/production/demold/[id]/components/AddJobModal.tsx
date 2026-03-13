"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { btn } from "@/styles/button";
import { Plus } from "lucide-react";
import { demoldService } from "@/services/demoldService";
import type { JobOrderLookupDto, PackSizeLookupDto } from "@/types/demold";
import CreatePackSizeModal from "@/components/pack-size/CreatePackSizeModal";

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
  const [jobOrders, setJobOrders] = useState<JobOrderLookupDto[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobOrderLookupDto | null>(null);

  const [packSizes, setPackSizes] = useState<PackSizeLookupDto[]>([]);
  const [selectedPackSize, setSelectedPackSize] = useState<PackSizeLookupDto | null>(null);
  const [isLoadingPacks, setIsLoadingPacks] = useState(false);

  const [showCreatePackSize, setShowCreatePackSize] = useState(false);

  // Reset all state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setJobOrders([]);
      setSelectedJob(null);
      setPackSizes([]);
      setSelectedPackSize(null);
    }
  }, [isOpen]);

  // Load job orders when modal opens
  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    setIsLoadingJobs(true);
    demoldService
      .lookupJobOrders()
      .then((res) => {
        if (isMounted && res.data.success && res.data.data) {
          setJobOrders(res.data.data.filter((j) => !existingJobOrderIds.includes(j.id)));
        }
      })
      .catch(() => {
        if (isMounted) setJobOrders([]);
      })
      .finally(() => {
        if (isMounted) setIsLoadingJobs(false);
      });
    return () => { isMounted = false; };
  }, [isOpen, existingJobOrderIds]);

  // Load pack sizes when a job is selected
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

  const handlePackSizeCreated = (newPs: { id: string; packSizeCode: string; amount: number }) => {
    const newItem: PackSizeLookupDto = {
      id: newPs.id,
      packSizeCode: newPs.packSizeCode,
      amount: newPs.amount,
    };
    setPackSizes((prev) => [...prev, newItem]);
    setSelectedPackSize(newItem);
    setShowCreatePackSize(false);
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
    <>
      <Modal isOpen={isOpen} onClose={onClose} className="max-w-lg" disableClickOutside>
        <div className="bg-brand-600 p-6 text-white">
          <div className="flex items-center gap-3">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            <h3 className="text-lg font-bold">เพิ่ม Job</h3>
          </div>
        </div>
        <div className="space-y-5 p-6">
          {/* --- Job No. Select --- */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Job No. <span className="text-red-500">*</span>
            </label>
            {isLoadingJobs ? (
              <div className="py-3 text-center text-xs text-gray-400">กำลังโหลด Job...</div>
            ) : (
              <Select
                value={selectedJob?.id ?? ""}
                onValueChange={(v) => {
                  const found = jobOrders.find((j) => j.id === v);
                  if (found) handleSelectJob(found);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="เลือก Job Order..." />
                </SelectTrigger>
                <SelectContent>
                  {jobOrders.map((job) => (
                    <SelectItem key={job.id} value={job.id}>
                      {job.jobNo} ({job.productShortName ?? job.productCode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* --- Pack Size Select --- */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Pack Size <span className="text-red-500">*</span>
              </label>
              {selectedJob && (
                <button
                  type="button"
                  onClick={() => setShowCreatePackSize(true)}
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-brand-200 bg-brand-50 text-brand-600 transition-colors hover:bg-brand-100"
                  title="เพิ่ม Pack Size ใหม่"
                >
                  <Plus size={14} />
                </button>
              )}
            </div>
            {!selectedJob ? (
              <input
                type="text"
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-center text-sm placeholder:text-slate-400 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-80 disabled:text-slate-700"
                placeholder="กรุณาเลือก Job No. ก่อน"
                disabled
              />
            ) : isLoadingPacks ? (
              <div className="py-3 text-center text-xs text-gray-400">กำลังโหลด Pack Size...</div>
            ) : packSizes.length > 0 ? (
              <Select
                value={selectedPackSize?.id ?? ""}
                onValueChange={(v) => {
                  const found = packSizes.find((ps) => ps.id === v);
                  setSelectedPackSize(found ?? null);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="เลือก Pack Size..." />
                </SelectTrigger>
                <SelectContent>
                  {packSizes.map((ps) => (
                    <SelectItem key={ps.id} value={ps.id}>
                      {ps.packSizeCode ?? "Default"} — บรรจุ {ps.amount} ชิ้น
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="py-2 text-xs text-amber-600 dark:text-amber-400">ไม่พบ Pack Size สำหรับสินค้านี้</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className={`${btn.base} ${btn.md} ${btn.secondary} flex-1`}
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!selectedJob || !selectedPackSize}
              className={`${btn.base} ${btn.md} ${btn.primary} flex-1`}
            >
              ยืนยันเพิ่ม Job
            </button>
          </div>
        </div>
      </Modal>

      {selectedJob && (
        <CreatePackSizeModal
          isOpen={showCreatePackSize}
          onClose={() => setShowCreatePackSize(false)}
          onCreated={handlePackSizeCreated}
          productCode={selectedJob.productCode}
        />
      )}
    </>
  );
}
