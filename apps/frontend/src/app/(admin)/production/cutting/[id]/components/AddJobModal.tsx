"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import MobileSearchSelect from "@/components/ui/MobileSearchSelect";
import { CommandItem } from "@/components/ui/command";
import { cuttingService } from "@/services/cuttingService";
import { Plus, X } from "lucide-react";
import { btn } from "@/styles/button";
import type { MachineLookupDto } from "@/types/cutting";
import type { JobOrderLookupDto } from "@/types/demold";

interface AddJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (job: {
    jobOrderId: string;
    jobNo: string;
    productCode: string;
    productShortName: string | null;
    machineCode: string;
  }) => void;
}

export default function AddJobModal({ isOpen, onClose, onConfirm }: AddJobModalProps) {
  const [jobOrders, setJobOrders] = useState<JobOrderLookupDto[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobOrderLookupDto | null>(null);

  const [machines, setMachines] = useState<MachineLookupDto[]>([]);
  const [selectedMachine, setSelectedMachine] = useState<MachineLookupDto | null>(null);
  const [isLoadingMachines, setIsLoadingMachines] = useState(false);

  // SearchSelect States
  const [jobPopoverOpen, setJobPopoverOpen] = useState(false);
  const [jobSearch, setJobSearch] = useState("");
  const [machinePopoverOpen, setMachinePopoverOpen] = useState(false);
  const [machineSearch, setMachineSearch] = useState("");

  // Reset all state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setJobOrders([]);
      setSelectedJob(null);
      setJobPopoverOpen(false);
      setJobSearch("");
      setMachines([]);
      setSelectedMachine(null);
      setMachinePopoverOpen(false);
      setMachineSearch("");
    }
  }, [isOpen]);

  // Load job orders when modal opens / search changes (server-side search + debounce)
  // ส่ง jobSearch ไป backend เพื่อให้ค้นเจอ job ที่อยู่นอก 50 รายการล่าสุด (Take(50))
  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;

    const delayDebounceFn = setTimeout(() => {
      if (isMounted) setIsLoadingJobs(true);
      cuttingService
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

  // Load machines when modal opens
  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    setIsLoadingMachines(true);
    cuttingService
      .lookupMachines()
      .then((res) => {
        if (isMounted && res.data.success && res.data.data) {
          setMachines(res.data.data);
        }
      })
      .catch(() => {
        if (isMounted) setMachines([]);
      })
      .finally(() => {
        if (isMounted) setIsLoadingMachines(false);
      });
    return () => { isMounted = false; };
  }, [isOpen]);

  const handleConfirm = () => {
    if (!selectedJob || !selectedMachine) return;
    onConfirm({
      jobOrderId: selectedJob.id,
      jobNo: selectedJob.jobNo,
      productCode: selectedJob.productCode,
      productShortName: selectedJob.productShortName,
      machineCode: selectedMachine.machineCode,
    });
    onClose();
  };

  return (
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
                    setSelectedJob(job);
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

        {/* --- Machine Select --- */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            เครื่องจักร <span className="text-black-500">*</span>
          </label>
          {isLoadingMachines ? (
            <div className="py-3 text-center text-xs text-gray-400">กำลังโหลดเครื่องจักร...</div>
          ) : machines.length > 0 ? (
            <MobileSearchSelect
              open={machinePopoverOpen}
              onOpenChange={setMachinePopoverOpen}
              value={selectedMachine ? `${selectedMachine.machineCode}${selectedMachine.machineName ? ` — ${selectedMachine.machineName}` : ""}` : ""}
              placeholder="เลือกเครื่องจักร..."
              searchPlaceholder="ค้นหาเครื่องจักร..."
              searchValue={machineSearch}
              onSearchChange={setMachineSearch}
            >
              {machines.map((m) => (
                <CommandItem
                  key={m.machineCode}
                  value={`${m.machineCode} ${m.machineName}`}
                  onSelect={() => {
                    setSelectedMachine(m);
                    setMachinePopoverOpen(false);
                  }}
                >
                  {m.machineCode}{m.machineName ? ` — ${m.machineName}` : ""}
                </CommandItem>
              ))}
            </MobileSearchSelect>
          ) : (
            <p className="text-xs text-amber-600 dark:text-amber-400">ไม่พบข้อมูลเครื่องจักร</p>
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
          disabled={!selectedJob || !selectedMachine}
          className={`${btn.base} ${btn.md} ${btn.primary} flex-1`}
        >
          ยืนยันเพิ่ม Job
        </button>
      </div>
    </Modal>
  );
}
