"use client";

import React, { useState, useEffect } from "react";
import { ChevronsUpDown } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverPortal,
} from "@/components/ui/popover";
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
  // Job combobox state
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [jobSearch, setJobSearch] = useState("");
  const [jobOrders, setJobOrders] = useState<JobOrderLookupDto[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);

  // Selection state
  const [selectedJob, setSelectedJob] = useState<JobOrderLookupDto | null>(null);

  // Machine combobox state
  const [machines, setMachines] = useState<MachineLookupDto[]>([]);
  const [selectedMachine, setSelectedMachine] = useState<MachineLookupDto | null>(null);
  const [isLoadingMachines, setIsLoadingMachines] = useState(false);
  const [machinePopoverOpen, setMachinePopoverOpen] = useState(false);

  // Reset all state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setPopoverOpen(false);
      setJobSearch("");
      setJobOrders([]);
      setSelectedJob(null);
      setMachines([]);
      setSelectedMachine(null);
    }
  }, [isOpen]);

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

  // Debounced search for job orders
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;

    const delayDebounceFn = setTimeout(() => {
      if (isMounted) setIsLoadingJobs(true);

      cuttingService
        .lookupJobOrders(jobSearch || undefined)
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
    }, 500);

    return () => {
      isMounted = false;
      clearTimeout(delayDebounceFn);
    };
  }, [isOpen, jobSearch, existingJobOrderIds]);

  const handleSelectJob = (job: JobOrderLookupDto) => {
    setSelectedJob(job);
  };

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
        {/* --- Job No. Combobox --- */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Job No. / รหัสสินค้า
          </label>
          <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={popoverOpen}
                className="w-full justify-between rounded-xl border-gray-300 px-4 py-3 text-sm font-semibold text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              >
                {selectedJob ? (
                  <span>
                    {selectedJob.jobNo}{" "}
                    <span className="text-gray-400">
                      ({selectedJob.productShortName ?? selectedJob.productCode})
                    </span>
                  </span>
                ) : (
                  "เลือก Job Order..."
                )}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverPortal>
              <PopoverContent className="w-80 p-0">
                <Command>
                  <CommandInput
                    placeholder="ค้นหา Job No. หรือ รหัสสินค้า..."
                    value={jobSearch}
                    onValueChange={setJobSearch}
                  />
                  <CommandList>
                    {isLoadingJobs && (
                      <div className="p-3 text-center text-xs text-gray-400">
                        กำลังค้นหา...
                      </div>
                    )}
                    <CommandEmpty>ไม่พบข้อมูล</CommandEmpty>
                    <CommandGroup>
                      {jobOrders.map((job) => (
                        <CommandItem
                          key={job.id}
                          value={job.jobNo}
                          onSelect={(currentValue: string) => {
                            const found = jobOrders.find(
                              (j) =>
                                j.jobNo.trim().toLowerCase() ===
                                currentValue.trim().toLowerCase(),
                            );
                            if (found) {
                              handleSelectJob(found);
                            }
                            setPopoverOpen(false);
                          }}
                        >
                          <span className="font-bold text-blue-700 dark:text-blue-400">
                            {job.jobNo}
                          </span>
                          <span className="ml-2 text-xs text-gray-400">
                            ({job.productShortName ?? job.productCode})
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </PopoverPortal>
          </Popover>
        </div>

        {/* --- Machine Combobox --- */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            เครื่องจักร
          </label>
          {isLoadingMachines ? (
            <div className="py-3 text-center text-xs text-gray-400">กำลังโหลดเครื่องจักร...</div>
          ) : machines.length > 0 ? (
            <Popover open={machinePopoverOpen} onOpenChange={setMachinePopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={machinePopoverOpen}
                  className="w-full justify-between rounded-xl border-gray-300 px-4 py-3 text-sm font-semibold text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  {selectedMachine ? (
                    <span>
                      {selectedMachine.machineCode}{" "}
                      {selectedMachine.machineName && (
                        <span className="text-gray-400">
                          — {selectedMachine.machineName}
                        </span>
                      )}
                    </span>
                  ) : (
                    "เลือกเครื่องจักร..."
                  )}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverPortal>
                <PopoverContent className="w-80 p-0">
                  <Command>
                    <CommandInput placeholder="ค้นหาเครื่องจักร..." />
                    <CommandList>
                      <CommandEmpty>ไม่พบข้อมูล</CommandEmpty>
                      <CommandGroup>
                        {machines.map((m) => (
                          <CommandItem
                            key={m.machineCode}
                            value={`${m.machineCode} ${m.machineName ?? ""}`}
                            onSelect={() => {
                              setSelectedMachine(m);
                              setMachinePopoverOpen(false);
                            }}
                          >
                            <span className="font-bold">
                              {m.machineCode}
                            </span>
                            {m.machineName && (
                              <span className="ml-2 text-xs text-gray-400">
                                — {m.machineName}
                              </span>
                            )}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </PopoverPortal>
            </Popover>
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
