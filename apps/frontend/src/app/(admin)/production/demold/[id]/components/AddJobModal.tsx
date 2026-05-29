"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import MobileSearchSelect from "@/components/ui/MobileSearchSelect";
import { CommandItem } from "@/components/ui/command";
import { btn } from "@/styles/button";
import { Plus, X } from "lucide-react";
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
}

export default function AddJobModal({ isOpen, onClose, onConfirm }: AddJobModalProps) {
  const [jobOrders, setJobOrders] = useState<JobOrderLookupDto[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobOrderLookupDto | null>(null);

  const [packSizes, setPackSizes] = useState<PackSizeLookupDto[]>([]);
  const [selectedPackSize, setSelectedPackSize] = useState<PackSizeLookupDto | null>(null);
  const [isLoadingPacks, setIsLoadingPacks] = useState(false);

  const [showCreatePackSize, setShowCreatePackSize] = useState(false);

  // SearchSelect States
  const [jobPopoverOpen, setJobPopoverOpen] = useState(false);
  const [jobSearch, setJobSearch] = useState("");
  const [packPopoverOpen, setPackPopoverOpen] = useState(false);
  const [packSearch, setPackSearch] = useState("");

  // Reset all state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setJobOrders([]);
      setSelectedJob(null);
      setJobPopoverOpen(false);
      setJobSearch("");
      setPackSizes([]);
      setSelectedPackSize(null);
      setPackPopoverOpen(false);
      setPackSearch("");
    }
  }, [isOpen]);

  // Load job orders when modal opens / search changes (server-side search + debounce)
  // ส่ง jobSearch ไป backend เพื่อให้ค้นเจอ job ที่อยู่นอก 50 รายการล่าสุด (Take(50))
  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;

    const delayDebounceFn = setTimeout(() => {
      if (isMounted) setIsLoadingJobs(true);
      demoldService
        .lookupJobOrders(jobSearch)
        .then((res) => {
          if (isMounted && res.data.success && res.data.data) {
            setJobOrders(res.data.data);
          }
        })
        .catch(() => {
          if (isMounted) setJobOrders([]);
        })
        .finally(() => {
          if (isMounted) setIsLoadingJobs(false);
        });
    }, 500);

    return () => {
      isMounted = false;
      clearTimeout(delayDebounceFn);
    };
  }, [isOpen, jobSearch]);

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

  const handlePackSizeCreated = (newPs: { id: string; packSizeCode: string; amount: number; packAmount: number }) => {
    const newItem: PackSizeLookupDto = {
      id: newPs.id,
      packSizeCode: newPs.packSizeCode,
      amount: newPs.amount,
      packAmount: newPs.packAmount,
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
      <Modal 
        isOpen={isOpen} 
        onClose={onClose} 
        showCloseButton={false}
        disableClickOutside={true}
        className="max-w-lg"
      >
        {/* Header */}
        <div className="bg-brand-500 flex items-center justify-between border-b border-white/10 p-6 text-white dark:border-gray-800">
          <div className="flex items-center space-x-3">
            <Plus className="h-5 w-5" />
            <h3 className="text-lg font-black tracking-tight">
              เพิ่ม Job
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 transition-colors hover:bg-white/10"
          >
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-8">
          {/* --- Job No. Select --- */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400">
              Job No. <span className="text-black-500">*</span>
            </label>
            <MobileSearchSelect
                open={jobPopoverOpen}
                onOpenChange={setJobPopoverOpen}
                isLoading={isLoadingJobs}
                value={selectedJob ? `${selectedJob.jobNo} (${selectedJob.productShortName ?? selectedJob.productCode})` : ""}
                placeholder="เลือก Job Order..."
                searchPlaceholder="ค้นหา Job No. หรือ รหัสสินค้า..."
                searchValue={jobSearch}
                onSearchChange={setJobSearch}
              >
                {jobOrders.map((job) => (
                  <CommandItem
                    key={job.id}
                    value={`${job.jobNo} ${job.productShortName ?? job.productCode}`}
                    onSelect={() => {
                      const found = jobOrders.find((j) => j.id === job.id);
                      if (found) handleSelectJob(found);
                      setJobPopoverOpen(false);
                    }}
                  >
                    {job.jobNo}
                    <span className="ml-2 text-xs text-slate-400">
                      ({job.productShortName ?? job.productCode})
                    </span>
                  </CommandItem>
                ))}
              </MobileSearchSelect>
          </div>

          {/* --- Pack Size Select --- */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400">
                Pack Size <span className="text-black-500">*</span>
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
              <MobileSearchSelect
                open={packPopoverOpen}
                onOpenChange={setPackPopoverOpen}
                value={selectedPackSize ? `${selectedPackSize.packSizeCode ?? "Default"} — บรรจุ ${selectedPackSize.amount} ชิ้น` : ""}
                placeholder="เลือก Pack Size..."
                searchPlaceholder="ค้นหา Pack Size..."
                searchValue={packSearch}
                onSearchChange={setPackSearch}
              >
                {packSizes.map((ps) => (
                  <CommandItem
                    key={ps.id}
                    value={`${ps.packSizeCode ?? "Default"} ${ps.amount}`}
                    onSelect={() => {
                      const found = packSizes.find((p) => p.id === ps.id);
                      setSelectedPackSize(found ?? null);
                      setPackPopoverOpen(false);
                    }}
                  >
                    {ps.packSizeCode ?? "Default"} — บรรจุ {ps.amount} ชิ้น
                  </CommandItem>
                ))}
              </MobileSearchSelect>
            ) : (
              <p className="py-2 text-xs text-amber-600 dark:text-amber-400">ไม่พบ Pack Size สำหรับสินค้านี้</p>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="flex space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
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
