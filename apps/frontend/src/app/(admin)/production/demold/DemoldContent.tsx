"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  PackageOpen,
  Search,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Calendar,
  Plus,
  X,
} from "lucide-react";
import { demoldService } from "@/services/demoldService";
import { masterService } from "@/services/masterService";
import type { ShiftLookupItem } from "@/types/master";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DemoldListDto, DemoldFilterParams } from "@/types/demold";
import { usePermission } from "@/hooks/usePermission";
import TableLoader from "@/components/ui/TableLoader";
import Pagination from "@/components/ui/pagination/Pagination";
import DatePickerModal from "@/components/ui/datepicker/DatePickerModal";

const PAGE_SIZE = 10;

const EMPTY_SEARCH = {
  jobNo: "",
  productCode: "",
  startDate: "",
  endDate: "",
};

function formatDate(isoDate: string): string {
  const date = new Date(isoDate + "T00:00:00");
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

const EMPTY_CREATE_FORM = {
  demoldDate: "",
  shiftId: null as number | null,
};

function readUrlState(): { page: number; search: typeof EMPTY_SEARCH } {
  if (typeof window === "undefined") {
    return { page: 1, search: EMPTY_SEARCH };
  }
  const params = new URLSearchParams(window.location.search);
  const page = Math.max(1, parseInt(params.get("page") || "1", 10) || 1);
  return {
    page,
    search: {
      jobNo: params.get("jobNo") || "",
      productCode: params.get("productCode") || "",
      startDate: params.get("startDate") || "",
      endDate: params.get("endDate") || "",
    },
  };
}

export default function DemoldContent() {
  const router = useRouter();
  const pathname = usePathname();
  const { canCreate } = usePermission("/production/demold");
  const [records, setRecords] = useState<DemoldListDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [currentPage, setCurrentPage] = useState(() => readUrlState().page);
  const [activeSearch, setActiveSearch] = useState(() => readUrlState().search);
  const [tempSearch, setTempSearch] = useState(activeSearch);

  useEffect(() => {
    const params = new URLSearchParams();
    if (currentPage > 1) params.set("page", String(currentPage));
    if (activeSearch.jobNo) params.set("jobNo", activeSearch.jobNo);
    if (activeSearch.productCode)
      params.set("productCode", activeSearch.productCode);
    if (activeSearch.startDate)
      params.set("startDate", activeSearch.startDate);
    if (activeSearch.endDate) params.set("endDate", activeSearch.endDate);
    const qs = params.toString();
    const newUrl = qs ? `${pathname}?${qs}` : pathname;
    const current = window.location.pathname + window.location.search;
    if (current !== newUrl) {
      window.history.replaceState(null, "", newUrl);
    }
  }, [currentPage, activeSearch, pathname]);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);
  const [createError, setCreateError] = useState<string | null>(null);

  // Shift dropdown state
  const [shifts, setShifts] = useState<ShiftLookupItem[]>([]);

  const fetchList = useCallback(async (filters: typeof EMPTY_SEARCH, page: number) => {
    try {
      setIsLoading(true);
      setError(null);

      const params: DemoldFilterParams = {
        page,
        pageSize: PAGE_SIZE,
      };
      if (filters.jobNo.trim()) params.jobNo = filters.jobNo.trim();
      if (filters.productCode.trim()) params.productCode = filters.productCode.trim();
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const res = await demoldService.getList(params);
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
    fetchList(activeSearch, currentPage);
  }, [fetchList, activeSearch, currentPage]);

  // Load shifts for create modal
  useEffect(() => {
    masterService
      .getShifts()
      .then((res) => {
        if (res.data.success && res.data.data) setShifts(res.data.data);
      })
      .catch(console.error);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setTempSearch((prev) => ({ ...prev, [name]: value }));
  };

  const handleDateChange = (name: string, value: string) => {
    setTempSearch((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveSearch(tempSearch);
    setCurrentPage(1);
    setIsSearchExpanded(false);
  };

  const handleClearSearch = () => {
    setTempSearch(EMPTY_SEARCH);
    setActiveSearch(EMPTY_SEARCH);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const isCreateFormValid = () => {
    if (!createForm.demoldDate) return false;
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

    try {
      setIsCreating(true);
      const res = await demoldService.create({
        demoldDate: createForm.demoldDate,
        shiftId: createForm.shiftId!,
      });
      if (res.data.success && res.data.data) {
        const { id } = res.data.data;
        router.push(`/production/demold/${id}`);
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
    setShowCreateModal(true);
  };

  return (
    <div className="space-y-4 p-4 md:p-6 ">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-brand-500">
            <PackageOpen className="h-8 w-8" />
          </span>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-white/90">
            บันทึกการแกะสินค้า (KAE)
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {canCreate && (
            <button
              onClick={handleOpenCreateModal}
              className="bg-brand-500 hover:bg-brand-600 flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-md transition active:scale-95"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              <span>เพิ่มสรุปแกะสินค้า</span>
            </button>
          )}
        </div>
      </div>

      <div className={dt.wrapper}>
        {/* Search Bar */}
        <div
          onClick={() => setIsSearchExpanded((v) => !v)}
          className={dt.searchBar}
        >
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
            <Search className="text-brand-500 h-4 w-4" />
            <span className="text-sm font-bold">ค้นหา</span>
          </div>
          {isSearchExpanded ? (
            <ChevronUp className="h-4 w-4 text-gray-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-gray-500" />
          )}
        </div>

        {isSearchExpanded && (
          <form onSubmit={handleSearchSubmit} className={dt.searchForm}>
            <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr]">
              {/* Job No. */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  Job No.
                </Label>
                <Input
                  name="jobNo"
                  value={tempSearch.jobNo}
                  onChange={handleInputChange}
                  placeholder="ระบุเลขที่ Job"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>

              {/* รหัสสินค้า */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  รหัสสินค้า
                </Label>
                <Input
                  name="productCode"
                  value={tempSearch.productCode}
                  onChange={handleInputChange}
                  placeholder="ระบุรหัสสินค้า"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>

              {/* วันที่แกะ (จาก - ถึง) */}
              <div className="space-y-2 sm:col-span-2 lg:col-span-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  วันที่แกะ (จาก - ถึง)
                </Label>
                <div className="flex items-center gap-2">
                  <DatePickerModal
                    value={tempSearch.startDate}
                    onSelect={(v) => handleDateChange("startDate", v)}
                    maxDate={new Date()}
                  />
                  <span className="shrink-0 text-xs text-gray-400">-</span>
                  <DatePickerModal
                    value={tempSearch.endDate}
                    onSelect={(v) => handleDateChange("endDate", v)}
                    maxDate={new Date()}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleClearSearch}
              >
                <RotateCcw className="h-4 w-4" />
                ล้างค่า
              </Button>
              <Button type="submit">
                <Search className="h-4 w-4" />
                ค้นหา
              </Button>
            </div>
          </form>
        )}

        {/* Table */}
        <div className={dt.scrollArea}>
          <table className={dt.table}>
            <thead className={dt.thead}>
              <tr>
                <th className={`${dt.th} w-32`}>วันที่แกะสินค้า</th>
                <th className={`${dt.thCenter} w-32`}>กะผลิต</th>
                <th className={`${dt.thCenter} w-24`}>จน. Job</th>
                <th className={`${dt.thCenter} w-24`}>พนักงาน</th>
                <th className={`${dt.thCenter} w-28`}>จำนวนรวม</th>
                <th className={`${dt.thCenter} w-20`}>จัดการ</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {isLoading ? (
                <TableLoader colSpan={6} />
              ) : error ? (
                <tr><td colSpan={6} className={dt.empty}><span className="text-error-500">{error}</span></td></tr>
              ) : records.length > 0 ? (
                records.map((rec) => (
                  <tr key={rec.id} className={dt.tr}>
                    <td className={dt.td}>
                      <div className="flex items-center space-x-3 text-slate-700">
                        <div className="rounded-lg bg-slate-100 p-2 text-slate-400 transition-colors group-hover:text-blue-600">
                          <Calendar size={16} />
                        </div>
                        <span className="font-bold">
                          {formatDate(rec.demoldDate)}
                        </span>
                      </div>
                    </td>
                    <td className={dt.tdCenter}>
                      <div className="text-sm font-bold text-gray-700 dark:text-gray-300">
                        กะ {rec.shiftName ?? "-"}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {rec.startTime?.slice(0, 5)}-{rec.endTime?.slice(0, 5)}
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
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => router.push(`/production/demold/${rec.id}`)}
                          title="ดูรายละเอียด"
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
                <tr><td colSpan={6} className={dt.empty}>ไม่พบข้อมูลที่ค้นหา...</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          pageSize={PAGE_SIZE}
          onPageChange={handlePageChange}
        />
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        showCloseButton={false}
        disableClickOutside={true}
        className="max-w-md"
      >
        {/* Header */}
        <div className="bg-brand-500 flex items-center justify-between border-b border-white/10 p-6 text-white dark:border-gray-800">
          <div className="flex items-center space-x-3">
            <Plus className="h-5 w-5" />
            <h3 className="text-lg font-black tracking-tight">
              เพิ่มสรุปแกะสินค้า
            </h3>
          </div>
          <button
            onClick={() => setShowCreateModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/10"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleCreate}>
          <div className="space-y-5 p-8">
            <div className="space-y-1.5">
              <label className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400">
                วันที่แกะสินค้า *
              </label>
              <DatePickerModal
                value={createForm.demoldDate}
                onSelect={(v) => setCreateForm((prev) => ({ ...prev, demoldDate: v }))}
                maxDate={new Date()}
              />
            </div>
            {/* กะผลิต */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400">
                กะผลิต *
              </label>
              <Select
                value={createForm.shiftId?.toString() ?? ""}
                onValueChange={(v) =>
                  setCreateForm((prev) => ({ ...prev, shiftId: Number(v) }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="เลือกกะผลิต..." />
                </SelectTrigger>
                <SelectContent>
                  {shifts.map((s) => (
                    <SelectItem key={s.id} value={s.id.toString()}>
                      {s.name} ({s.startTime.slice(0, 5)} - {s.endTime.slice(0, 5)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* Error message */}
            {createError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                {createError}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className={`${btn.base} ${btn.md} ${btn.secondary} flex-1`}
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isCreating || !isCreateFormValid()}
              className={`${btn.base} ${btn.md} ${btn.primary} flex-1`}
            >
              {isCreating ? "กำลังสร้าง..." : "ยืนยันสร้าง"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
