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
  // Job combobox state
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [jobSearch, setJobSearch] = useState("");
  const [jobOrders, setJobOrders] = useState<JobOrderLookupDto[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);

  // Selection state
  const [selectedJob, setSelectedJob] = useState<JobOrderLookupDto | null>(null);
  const [packSizes, setPackSizes] = useState<PackSizeLookupDto[]>([]);
  const [selectedPackSize, setSelectedPackSize] = useState<PackSizeLookupDto | null>(null);
  const [isLoadingPacks, setIsLoadingPacks] = useState(false);

  // Pack size combobox state
  const [packPopoverOpen, setPackPopoverOpen] = useState(false);

  // Reset all state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setPopoverOpen(false);
      setJobSearch("");
      setJobOrders([]);
      setSelectedJob(null);
      setPackSizes([]);
      setSelectedPackSize(null);
    }
  }, [isOpen]);

  // Debounced search for job orders
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;

    const delayDebounceFn = setTimeout(() => {
      if (isMounted) setIsLoadingJobs(true);

      demoldService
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

        {/* --- Pack Size Combobox --- */}
        {selectedJob && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Pack Size</label>
            {isLoadingPacks ? (
              <div className="text-center text-xs text-gray-400 py-3">กำลังโหลด Pack Size...</div>
            ) : packSizes.length > 0 ? (
              <Popover open={packPopoverOpen} onOpenChange={setPackPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={packPopoverOpen}
                    className="w-full justify-between rounded-xl border-gray-300 px-4 py-3 text-sm font-semibold text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  >
                    {selectedPackSize ? (
                      <span>
                        {selectedPackSize.packSizeCode ?? "Default"}{" "}
                        <span className="text-gray-400">
                          — บรรจุ {selectedPackSize.amount} ชิ้น
                        </span>
                      </span>
                    ) : (
                      "เลือก Pack Size..."
                    )}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverPortal>
                  <PopoverContent className="w-80 p-0">
                    <Command>
                      <CommandInput placeholder="ค้นหา Pack Size..." />
                      <CommandList>
                        <CommandEmpty>ไม่พบข้อมูล</CommandEmpty>
                        <CommandGroup>
                          {packSizes.map((ps) => (
                            <CommandItem
                              key={ps.id}
                              value={`${ps.packSizeCode ?? "Default"} ${ps.amount}`}
                              onSelect={() => {
                                setSelectedPackSize(ps);
                                setPackPopoverOpen(false);
                              }}
                            >
                              <span className="font-bold">
                                {ps.packSizeCode ?? "Default"}
                              </span>
                              <span className="ml-2 text-xs text-gray-400">
                                — บรรจุ {ps.amount} ชิ้น
                              </span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </PopoverPortal>
              </Popover>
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
