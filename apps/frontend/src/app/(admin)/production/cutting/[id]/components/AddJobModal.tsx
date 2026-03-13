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
import { cuttingService } from "@/services/cuttingService";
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
  existingJobOrderIds: string[];
}

export default function AddJobModal({ isOpen, onClose, onConfirm, existingJobOrderIds }: AddJobModalProps) {
  const [jobOrders, setJobOrders] = useState<JobOrderLookupDto[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobOrderLookupDto | null>(null);

  const [machines, setMachines] = useState<MachineLookupDto[]>([]);
  const [selectedMachine, setSelectedMachine] = useState<MachineLookupDto | null>(null);
  const [isLoadingMachines, setIsLoadingMachines] = useState(false);

  // Reset all state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setJobOrders([]);
      setSelectedJob(null);
      setMachines([]);
      setSelectedMachine(null);
    }
  }, [isOpen]);

  // Load job orders when modal opens
  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    setIsLoadingJobs(true);
    cuttingService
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
                setSelectedJob(found ?? null);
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

        {/* --- Machine Select --- */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            เครื่องจักร <span className="text-red-500">*</span>
          </label>
          {isLoadingMachines ? (
            <div className="py-3 text-center text-xs text-gray-400">กำลังโหลดเครื่องจักร...</div>
          ) : machines.length > 0 ? (
            <Select
              value={selectedMachine?.machineCode ?? ""}
              onValueChange={(v) => {
                const found = machines.find((m) => m.machineCode === v);
                setSelectedMachine(found ?? null);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="เลือกเครื่องจักร..." />
              </SelectTrigger>
              <SelectContent>
                {machines.map((m) => (
                  <SelectItem key={m.machineCode} value={m.machineCode}>
                    {m.machineCode}{m.machineName ? ` — ${m.machineName}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <p className="text-xs text-amber-600 dark:text-amber-400">ไม่พบข้อมูลเครื่องจักร</p>
          )}
        </div>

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
            disabled={!selectedJob || !selectedMachine}
            className="bg-brand-500 hover:bg-brand-600 flex-1 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md transition active:scale-95 disabled:opacity-50"
          >
            ยืนยันเพิ่ม Job
          </button>
        </div>
      </div>
    </Modal>
  );
}
