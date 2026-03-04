"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ChevronsUpDown, CalendarIcon, Scissors, Check } from "lucide-react";
import { format, parse } from "date-fns";
import { th } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import { cuttingService } from "@/services/cuttingService";
import { masterService } from "@/services/masterService";
import type { ShiftLookupItem } from "@/types/master";
import { dt } from "@/styles/dataTable";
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
import type { CuttingListDto, CuttingFilterParams } from "@/types/cutting";
import type { JobOrderLookupDto } from "@/types/demold";
import { usePermission } from "@/hooks/usePermission";

const PAGE_SIZE = 10;

const EMPTY_SEARCH = {
  jobNo: "",
  productCode: "",
  machineCode: "",
  startDate: "",
  endDate: "",
};

const EMPTY_CREATE_FORM = {
  cuttingDate: "",
  shiftId: null as number | null,
};

export default function CuttingContent() {
  const router = useRouter();
  const { canCreate } = usePermission("/production/cutting");
  const [records, setRecords] = useState<CuttingListDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [tempSearch, setTempSearch] = useState(EMPTY_SEARCH);
  const [activeSearch, setActiveSearch] = useState(EMPTY_SEARCH);
  const [currentPage, setCurrentPage] = useState(1);

  // Job No. combobox state for search
  const [searchJobPopoverOpen, setSearchJobPopoverOpen] = useState(false);
  const [searchJobInput, setSearchJobInput] = useState("");
  const [searchJobOrders, setSearchJobOrders] = useState<JobOrderLookupDto[]>([]);
  const [isLoadingSearchJobs, setIsLoadingSearchJobs] = useState(false);

  // Product Code combobox state for search
  const [searchProductPopoverOpen, setSearchProductPopoverOpen] = useState(false);
  const [searchProductInput, setSearchProductInput] = useState("");
  const [searchProductCodes, setSearchProductCodes] = useState<JobOrderLookupDto[]>([]);
  const [isLoadingSearchProducts, setIsLoadingSearchProducts] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);
  const [createError, setCreateError] = useState<string | null>(null);

  // Shift dropdown state
  const [shifts, setShifts] = useState<ShiftLookupItem[]>([]);
  const [shiftPopoverOpen, setShiftPopoverOpen] = useState(false);

  const fetchList = useCallback(async (filters: typeof EMPTY_SEARCH, page: number) => {
    try {
      setIsLoading(true);
      setError(null);

      const params: CuttingFilterParams = {
        page,
        pageSize: PAGE_SIZE,
      };
      if (filters.jobNo.trim()) params.jobNo = filters.jobNo.trim();
      if (filters.productCode.trim()) params.productCode = filters.productCode.trim();
      if (filters.machineCode.trim()) params.machineCode = filters.machineCode.trim();
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const res = await cuttingService.getList(params);
      if (res.data.success && res.data.data) {
        const paginated = res.data.data;
        setRecords(paginated.items);
        setTotalCount(paginated.totalCount);
        setTotalPages(paginated.totalPages);
      } else {
        setRecords([]);
        setTotalCount(0);
        setTotalPages(1);
      }
    } catch {
      setError("เกิดข้อผิดพลาดในการโหลดข้อมูล");
      setRecords([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList(EMPTY_SEARCH, 1);
  }, [fetchList]);

  // Load shifts for create modal
  useEffect(() => {
    masterService
      .getShifts()
      .then((res) => {
        if (res.data.success && res.data.data) setShifts(res.data.data);
      })
      .catch(console.error);
  }, []);

  const selectedShift = shifts.find((s) => s.id === createForm.shiftId);

  // Debounced search for Job No. combobox
  useEffect(() => {
    if (!isSearchExpanded) return;
    let isMounted = true;
    const delay = setTimeout(() => {
      if (isMounted) setIsLoadingSearchJobs(true);
      cuttingService
        .lookupJobOrders(searchJobInput || undefined)
        .then((res) => {
          if (isMounted && res.data.success && res.data.data) {
            setSearchJobOrders(res.data.data);
          }
        })
        .catch(() => { if (isMounted) setSearchJobOrders([]); })
        .finally(() => { if (isMounted) setIsLoadingSearchJobs(false); });
    }, 500);
    return () => { isMounted = false; clearTimeout(delay); };
  }, [isSearchExpanded, searchJobInput]);

  // Debounced search for Product Code combobox
  useEffect(() => {
    if (!isSearchExpanded) return;
    let isMounted = true;
    const delay = setTimeout(() => {
      if (isMounted) setIsLoadingSearchProducts(true);
      cuttingService
        .lookupJobOrders(searchProductInput || undefined)
        .then((res) => {
          if (isMounted && res.data.success && res.data.data) {
            // deduplicate by productCode
            const unique = res.data.data.filter(
              (item, idx, arr) => arr.findIndex((x) => x.productCode === item.productCode) === idx
            );
            setSearchProductCodes(unique);
          }
        })
        .catch(() => { if (isMounted) setSearchProductCodes([]); })
        .finally(() => { if (isMounted) setIsLoadingSearchProducts(false); });
    }, 500);
    return () => { isMounted = false; clearTimeout(delay); };
  }, [isSearchExpanded, searchProductInput]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setTempSearch((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveSearch(tempSearch);
    setCurrentPage(1);
    setIsSearchExpanded(false);
    fetchList(tempSearch, 1);
  };

  const handleClearSearch = () => {
    setTempSearch(EMPTY_SEARCH);
    setActiveSearch(EMPTY_SEARCH);
    setSearchJobInput("");
    setSearchProductInput("");
    setCurrentPage(1);
    fetchList(EMPTY_SEARCH, 1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchList(activeSearch, page);
  };

  // ── Create Modal ──

  const isCreateFormValid = () => {
    if (!createForm.cuttingDate) return false;
    if (!createForm.shiftId) return false;
    return true;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (!isCreateFormValid()) {
      setCreateError("กรุณาเลือกวันที่และกะผลิต");
      return;
    }

    const shift = shifts.find((s) => s.id === createForm.shiftId);
    if (!shift) {
      setCreateError("กรุณาเลือกกะผลิต");
      return;
    }

    try {
      setIsCreating(true);
      const res = await cuttingService.create({
        cuttingDate: createForm.cuttingDate,
        startTime: shift.startTime.slice(0, 5),
        endTime: shift.endTime.slice(0, 5),
      });
      if (res.data.success && res.data.data) {
        const { id } = res.data.data;
        router.push(`/production/cutting/${id}`);
      } else {
        setCreateError("ไม่สามารถสร้างบันทึกได้ กรุณาลองใหม่");
      }
    } catch {
      setCreateError("เกิดข้อผิดพลาดในการเชื่อมต่อ API — ตรวจสอบ VPN / Backend");
    } finally {
      setIsCreating(false);
    }
  };

  const handleOpenCreateModal = () => {
    setCreateForm(EMPTY_CREATE_FORM);
    setCreateError(null);
    setShiftPopoverOpen(false);
    setShowCreateModal(true);
  };

  const indexOfFirst = (currentPage - 1) * PAGE_SIZE;
  const indexOfLast = Math.min(indexOfFirst + PAGE_SIZE, totalCount);

  return (
    <div className="space-y-4 p-4 md:p-6 ">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-800 dark:text-white/90">
          <Scissors className="h-5 w-5 text-blue-500" />
          รายงานสรุปตัดสินค้า
        </h2>
        {canCreate && (
          <button
            onClick={handleOpenCreateModal}
            className="bg-brand-500 hover:bg-brand-600 flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-md transition active:scale-95"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            <span>เพิ่มบันทึกการตัด</span>
          </button>
        )}
      </div>

      <div className={dt.wrapper}>
        {/* Search Bar */}
        <div onClick={() => setIsSearchExpanded((v) => !v)} className={dt.searchBar}>
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
            <svg className="text-brand-500 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span className="text-sm font-bold">ค้นหา</span>
          </div>
          <svg
            className={`h-4 w-4 text-gray-500 transition-transform ${isSearchExpanded ? "rotate-180" : ""}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>

        {isSearchExpanded && (
          <form onSubmit={handleSearchSubmit} className={dt.searchForm}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {/* Job No. Combobox */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">Job No.</label>
                <Popover open={searchJobPopoverOpen} onOpenChange={setSearchJobPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={searchJobPopoverOpen}
                      className="w-full justify-between rounded-md border-gray-300 px-3 py-2 text-sm font-medium text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    >
                      {tempSearch.jobNo || "เลือก Job No."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverPortal>
                    <PopoverContent className="w-80 p-0">
                      <Command>
                        <CommandInput
                          placeholder="ค้นหา Job No. หรือ รหัสสินค้า..."
                          value={searchJobInput}
                          onValueChange={setSearchJobInput}
                        />
                        <CommandList>
                          {isLoadingSearchJobs && (
                            <div className="p-3 text-center text-xs text-gray-400">กำลังค้นหา...</div>
                          )}
                          <CommandEmpty>ไม่พบข้อมูล</CommandEmpty>
                          <CommandGroup>
                            {searchJobOrders.map((job) => (
                              <CommandItem
                                key={job.id}
                                value={job.jobNo}
                                onSelect={(val: string) => {
                                  const found = searchJobOrders.find(
                                    (j) => j.jobNo.trim().toLowerCase() === val.trim().toLowerCase()
                                  );
                                  if (found) {
                                    setTempSearch((prev) => ({
                                      ...prev,
                                      jobNo: found.jobNo,
                                      productCode: found.productCode,
                                    }));
                                  }
                                  setSearchJobPopoverOpen(false);
                                }}
                              >
                                <span className="font-bold text-blue-700 dark:text-blue-400">{job.jobNo}</span>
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

              {/* Product Code Combobox */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">รหัสสินค้า</label>
                <Popover open={searchProductPopoverOpen} onOpenChange={setSearchProductPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={searchProductPopoverOpen}
                      className="w-full justify-between rounded-md border-gray-300 px-3 py-2 text-sm font-medium text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    >
                      {tempSearch.productCode || "เลือกรหัสสินค้า"}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverPortal>
                    <PopoverContent className="w-80 p-0">
                      <Command>
                        <CommandInput
                          placeholder="ค้นหารหัสสินค้า..."
                          value={searchProductInput}
                          onValueChange={setSearchProductInput}
                        />
                        <CommandList>
                          {isLoadingSearchProducts && (
                            <div className="p-3 text-center text-xs text-gray-400">กำลังค้นหา...</div>
                          )}
                          <CommandEmpty>ไม่พบข้อมูล</CommandEmpty>
                          <CommandGroup>
                            {searchProductCodes.map((job) => (
                              <CommandItem
                                key={job.productCode}
                                value={job.productCode}
                                onSelect={(val: string) => {
                                  const found = searchProductCodes.find(
                                    (j) => j.productCode.trim().toLowerCase() === val.trim().toLowerCase()
                                  );
                                  if (found) {
                                    setTempSearch((prev) => ({
                                      ...prev,
                                      productCode: found.productCode,
                                    }));
                                  }
                                  setSearchProductPopoverOpen(false);
                                }}
                              >
                                <span className="font-bold">{job.productCode}</span>
                                {job.productShortName && (
                                  <span className="ml-2 text-xs text-gray-400">
                                    ({job.productShortName})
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
              </div>

              {/* Machine Code text input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">รหัสเครื่องจักร</label>
                <input
                  name="machineCode"
                  value={tempSearch.machineCode}
                  onChange={handleInputChange}
                  type="text"
                  placeholder="ระบุเครื่องจักร"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 transition outline-none focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>

              {/* Start Date Picker */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">วันที่เริ่มต้น</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start rounded-md border-gray-300 px-3 py-2 text-left text-sm font-medium dark:border-gray-700 dark:bg-gray-900 dark:text-white",
                        !tempSearch.startDate && "text-gray-400"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4 opacity-50" />
                      {tempSearch.startDate
                        ? format(parse(tempSearch.startDate, "yyyy-MM-dd", new Date()), "d MMM yyyy", { locale: th })
                        : "เลือกวันที่"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverPortal>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={tempSearch.startDate ? parse(tempSearch.startDate, "yyyy-MM-dd", new Date()) : undefined}
                        onSelect={(date) => {
                          setTempSearch((prev) => ({
                            ...prev,
                            startDate: date ? format(date, "yyyy-MM-dd") : "",
                          }));
                        }}
                      />
                    </PopoverContent>
                  </PopoverPortal>
                </Popover>
              </div>

              {/* End Date Picker */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">วันที่สิ้นสุด</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start rounded-md border-gray-300 px-3 py-2 text-left text-sm font-medium dark:border-gray-700 dark:bg-gray-900 dark:text-white",
                        !tempSearch.endDate && "text-gray-400"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4 opacity-50" />
                      {tempSearch.endDate
                        ? format(parse(tempSearch.endDate, "yyyy-MM-dd", new Date()), "d MMM yyyy", { locale: th })
                        : "เลือกวันที่"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverPortal>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={tempSearch.endDate ? parse(tempSearch.endDate, "yyyy-MM-dd", new Date()) : undefined}
                        onSelect={(date) => {
                          setTempSearch((prev) => ({
                            ...prev,
                            endDate: date ? format(date, "yyyy-MM-dd") : "",
                          }));
                        }}
                      />
                    </PopoverContent>
                  </PopoverPortal>
                </Popover>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={handleClearSearch}
                className="flex items-center gap-1.5 rounded-lg bg-gray-100 px-5 py-2 text-sm font-bold text-gray-700 transition hover:bg-gray-200 active:scale-95 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                ล้างค่า
              </button>
              <button type="submit"
                className="bg-brand-500 hover:bg-brand-600 flex items-center gap-1.5 rounded-lg px-7 py-2 text-sm font-bold text-white shadow-md transition active:scale-95">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                ค้นหา
              </button>
            </div>
          </form>
        )}

        {/* Table */}
        <div className={dt.scrollArea}>
          <table className={dt.table}>
            <thead className={dt.thead}>
              <tr>
                <th className={`${dt.thCenter} w-32`}>วันที่ตัด</th>
                <th className={`${dt.thCenter} w-24`}>เวลาเริ่ม</th>
                <th className={`${dt.thCenter} w-24`}>เวลาสิ้นสุด</th>
                <th className={dt.th}>Job No. / สินค้า</th>
                <th className={`${dt.thCenter} w-24`}>รายการ</th>
                <th className={`${dt.thCenter} w-24`}>พนักงาน</th>
                <th className={`${dt.thCenter} w-28`}>จำนวนรวม</th>
                <th className={dt.th}>ผู้บันทึก</th>
                <th className={`${dt.thCenter} w-20`}>Tool</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {isLoading ? (
                <tr><td colSpan={9} className={dt.empty}>กำลังโหลดข้อมูล...</td></tr>
              ) : error ? (
                <tr><td colSpan={9} className={dt.empty}><span className="text-error-500">{error}</span></td></tr>
              ) : records.length > 0 ? (
                records.map((rec) => (
                  <tr key={rec.id} className={dt.tr}>
                    <td className={dt.tdCenter}>
                      <span className="font-bold text-gray-700 dark:text-gray-300">
                        {new Date(rec.cuttingDate + "T00:00:00").toLocaleDateString("th-TH")}
                      </span>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="text-sm text-gray-600 dark:text-gray-400">{rec.startTime?.slice(0, 5)}</span>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="text-sm text-gray-600 dark:text-gray-400">{rec.endTime?.slice(0, 5)}</span>
                    </td>
                    <td className={dt.td}>
                      <div className="space-y-1">
                        {rec.items.map((item) => (
                          <div key={item.id} className="flex items-center gap-2 text-xs">
                            <span className="rounded border border-blue-100 bg-blue-50 px-1.5 py-0.5 font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                              {item.jobNo}
                            </span>
                            <span className="text-gray-600 dark:text-gray-400">
                              {item.productShortName ?? item.productCode}
                            </span>
                            <span className="text-[10px] font-black uppercase tracking-tight text-indigo-500 dark:text-indigo-400">
                              {item.machineCode}
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="font-bold text-gray-700 dark:text-gray-300">{rec.itemCount}</span>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="font-bold text-gray-700 dark:text-gray-300">{rec.staffCount}</span>
                    </td>
                    <td className={dt.tdCenter}>
                      <span className="font-black text-emerald-700 dark:text-emerald-400">
                        {rec.totalQty.toLocaleString()}
                      </span>
                    </td>
                    <td className={dt.td}>
                      <div className="text-xs font-bold text-gray-700 dark:text-gray-300">{rec.createdBy}</div>
                      {rec.updatedBy && (
                        <div className="text-[10px] italic text-gray-400">Upd: {rec.updatedBy}</div>
                      )}
                    </td>
                    <td className={dt.td}>
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => router.push(`/production/cutting/${rec.id}`)}
                          title="แก้ไข"
                          className="flex items-center justify-center rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-600 shadow-sm transition hover:border-blue-600 hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={9} className={dt.empty}>ไม่พบข้อมูลการตัดสินค้า...</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalCount > 0 && (
          <div className={dt.footer}>
            <span className={dt.footerText}>
              Showing {indexOfFirst + 1}-{indexOfLast} of {totalCount} entries
            </span>
            <div className="flex items-center gap-1">
              <button onClick={() => handlePageChange(Math.max(currentPage - 1, 1))} disabled={currentPage === 1} className={dt.navBtn}>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button key={page} onClick={() => handlePageChange(page)}
                  className={currentPage === page ? dt.pageBtnActive : dt.pageBtn}>
                  {page}
                </button>
              ))}
              <button onClick={() => handlePageChange(Math.min(currentPage + 1, totalPages))} disabled={currentPage === totalPages} className={dt.navBtn}>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} className="max-w-md">
        <div className="bg-brand-600 p-6 text-white">
          <div className="flex items-center gap-3">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            <h3 className="text-lg font-bold">เพิ่มบันทึกการตัดสินค้า</h3>
          </div>
        </div>
        <form onSubmit={handleCreate} className="space-y-5 p-6">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              วันที่ตัดสินค้า *
            </label>
            <input
              type="date"
              name="cuttingDate"
              value={createForm.cuttingDate}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, cuttingDate: e.target.value }))}
              required
              className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </div>
          {/* กะผลิต — Combobox */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              กะผลิต *
            </label>
            <Popover open={shiftPopoverOpen} onOpenChange={setShiftPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={shiftPopoverOpen}
                  className="w-full justify-between rounded-xl border-gray-300 px-4 py-3 text-sm font-semibold text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  {selectedShift ? (
                    <span>
                      {selectedShift.name}{" "}
                      <span className="text-gray-400">
                        ({selectedShift.startTime.slice(0, 5)} -{" "}
                        {selectedShift.endTime.slice(0, 5)})
                      </span>
                    </span>
                  ) : (
                    "เลือกกะผลิต..."
                  )}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverPortal>
                <PopoverContent className="w-80 p-0" side="bottom">
                  <Command>
                    <CommandInput placeholder="ค้นหากะผลิต..." />
                    <CommandList>
                      <CommandEmpty>ไม่พบข้อมูลกะผลิต</CommandEmpty>
                      <CommandGroup>
                        {shifts.map((s) => (
                          <CommandItem
                            key={s.id}
                            value={`${s.name} ${s.startTime} ${s.endTime}`}
                            onSelect={() => {
                              setCreateForm((prev) => ({
                                ...prev,
                                shiftId: prev.shiftId === s.id ? null : s.id,
                              }));
                              setShiftPopoverOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                createForm.shiftId === s.id ? "opacity-100" : "opacity-0"
                              )}
                            />
                            <span className="font-bold">{s.name}</span>
                            <span className="ml-2 text-xs text-gray-400">
                              {s.startTime.slice(0, 5)} - {s.endTime.slice(0, 5)}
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

          {/* แสดงเวลาเริ่ม/สิ้นสุดจาก shift */}
          {selectedShift && (
            <div className="flex gap-4">
              <div className="flex-1 rounded-xl border border-blue-100 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-900/20">
                <p className="text-[9px] font-bold uppercase text-blue-400">เวลาเริ่ม</p>
                <p className="text-sm font-black text-blue-700 dark:text-blue-400">
                  {selectedShift.startTime.slice(0, 5)} น.
                </p>
              </div>
              <div className="flex-1 rounded-xl border border-blue-100 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-900/20">
                <p className="text-[9px] font-bold uppercase text-blue-400">เวลาสิ้นสุด</p>
                <p className="text-sm font-black text-blue-700 dark:text-blue-400">
                  {selectedShift.endTime.slice(0, 5)} น.
                </p>
              </div>
            </div>
          )}
          {/* Error message */}
          {createError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
              {createError}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-bold text-gray-600 transition hover:bg-gray-50 active:scale-95 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isCreating || !isCreateFormValid()}
              className="bg-brand-500 hover:bg-brand-600 flex-1 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md transition active:scale-95 disabled:opacity-50"
            >
              {isCreating ? "กำลังสร้าง..." : "ยืนยันสร้าง"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
