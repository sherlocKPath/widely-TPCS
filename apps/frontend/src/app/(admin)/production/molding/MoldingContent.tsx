"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Layers,
  Plus,
  Edit2,
  ChevronDown,
  ChevronUp,
  Search,
  RotateCcw,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import TableLoader from "@/components/ui/TableLoader";
import Pagination from "@/components/ui/pagination/Pagination";
import { productionService } from "@/services/productionService";
import { masterService } from "@/services/masterService";
import { usePermission } from "@/hooks/usePermission";
import Badge from "@/components/ui/badge/Badge";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { Modal } from "@/components/ui/modal";
import { toast } from "sonner";
import DatePickerModal from "@/components/ui/datepicker/DatePickerModal";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  ProductionOrderGroupDto,
  ProductionOrderFilterParams,
  ProductionOrderDeleteInfo,
} from "@/types/molding";
import type { JobOrderItem } from "@/types/production";
import type { JobStatusOption } from "@/types/master";
import CreateMoldingModal from "./components/CreateMoldingModal";

const PAGE_SIZE = 10;

/** สถานะที่แสดงในหน้า Molding */
const MOLDING_STATUSES = "MAT_ISSUED,IN_PRODUCTION,COMPLETED";

const STATUS_COLOR: Record<string, "success" | "warning" | "info" | "error"> = {
  MAT_ISSUED: "success",
  IN_PRODUCTION: "warning",
  COMPLETED: "error",
};

const EMPTY_SEARCH = {
  jobNo: "",
  productCode: "",
  startDate: "",
  endDate: "",
  status: "",
};

function formatDate(value: string | null | undefined): string {
  if (!value) return "-";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "-";
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatTime(value: string | null | undefined): string {
  if (!value) return "";
  return value.slice(0, 5);
}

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
      status: params.get("status") || "",
    },
  };
}

export default function MoldingContent() {
  const router = useRouter();
  const pathname = usePathname();
  const { canCreate, canEdit, canDelete } = usePermission("/production/molding");

  // List state
  const [groups, setGroups] = useState<ProductionOrderGroupDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Expand/Collapse
  const [expandedJobs, setExpandedJobs] = useState<Record<string, boolean>>({});

  const [jobStatuses, setJobStatuses] = useState<JobStatusOption[]>([]);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [currentPage, setCurrentPage] = useState(() => readUrlState().page);
  const [activeSearch, setActiveSearch] = useState(() => readUrlState().search);
  const [tempSearch, setTempSearch] = useState(activeSearch);
  const [selectedJobOrder, setSelectedJobOrder] = useState<JobOrderItem | null>(null);

  // ลบรายการขึ้นรูป (ทั้ง production order)
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; jobNo: string } | null>(null);
  const [deleteInfo, setDeleteInfo] = useState<ProductionOrderDeleteInfo | null>(null);
  const [confirmJobNo, setConfirmJobNo] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    let ignore = false;
    masterService
      .getJobStatuses()
      .then((res) => {
        if (!ignore && res.data.success && res.data.data) {
          setJobStatuses(res.data.data);
        }
      })
      .catch(() => { });

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (currentPage > 1) params.set("page", String(currentPage));
    if (activeSearch.jobNo) params.set("jobNo", activeSearch.jobNo);
    if (activeSearch.productCode)
      params.set("productCode", activeSearch.productCode);
    if (activeSearch.startDate)
      params.set("startDate", activeSearch.startDate);
    if (activeSearch.endDate) params.set("endDate", activeSearch.endDate);
    if (activeSearch.status) params.set("status", activeSearch.status);
    const qs = params.toString();
    const newUrl = qs ? `${pathname}?${qs}` : pathname;
    const current = window.location.pathname + window.location.search;
    if (current !== newUrl) {
      window.history.replaceState(null, "", newUrl);
    }
  }, [currentPage, activeSearch, pathname]);

  const toggleExpand = (jobOrderId: string) => {
    setExpandedJobs((prev) => ({
      ...prev,
      [jobOrderId]: !prev[jobOrderId],
    }));
  };

  const fetchList = useCallback(async (filters: typeof EMPTY_SEARCH, page: number) => {
    try {
      setIsLoading(true);
      setError(null);

      const params: ProductionOrderFilterParams = {
        page,
        pageSize: PAGE_SIZE,
        status: filters.status || MOLDING_STATUSES,
      };
      if (filters.jobNo.trim()) params.jobNo = filters.jobNo.trim();
      if (filters.productCode.trim()) params.productCode = filters.productCode.trim();
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const res = await productionService.getGroupedOrders(params);
      if (res.data.success && res.data.data) {
        const paginated = res.data.data;
        setGroups(paginated.items);
        setTotalCount(paginated.totalCount);
        setTotalPages(paginated.totalPages);
      } else {
        setGroups([]);
        setTotalCount(0);
        setTotalPages(1);
      }
    } catch {
      setError("เกิดข้อผิดพลาดในการโหลดข้อมูล");
      setGroups([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList(activeSearch, currentPage);
  }, [fetchList, activeSearch, currentPage]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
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

  /** สร้าง JobOrderItem object สำหรับ CreateMoldingModal จาก group data */
  const openCreateModal = (group: ProductionOrderGroupDto) => {
    const jobOrderItem: JobOrderItem = {
      id: group.jobOrderId,
      jobNo: group.jobNo,
      productCode: group.productCode,
      shortCode: "",
      quantity: 0,
      orderDate: "",
      statusCode: group.statusCode,
      statusName: group.statusName,
      hasMoldingRecord: group.orderCount > 0,
      rollCount: null,
      vacPieces: null,
      cutPieces: null,
      demoldPieces: null,
    };
    setSelectedJobOrder(jobOrderItem);
  };

  const handleDeleteClick = async (orderId: string, jobNo: string) => {
    setDeleteTarget({ id: orderId, jobNo });
    setDeleteInfo(null);
    setConfirmJobNo("");
    try {
      const res = await productionService.getOrderDeleteInfo(orderId);
      if (res.data.success && res.data.data) setDeleteInfo(res.data.data);
    } catch {
      /* เช็คไม่ได้ก็ยังลบได้ แค่ไม่มีคำเตือน downstream */
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteLoading(true);
      const res = await productionService.deleteProductionOrder(deleteTarget.id);
      if (res.data.success) {
        toast.success("ลบรายการขึ้นรูปเรียบร้อยแล้ว");
        setDeleteTarget(null);
        fetchList(activeSearch, currentPage);
      } else {
        toast.error(res.data.message || "เกิดข้อผิดพลาด");
      }
    } catch (err) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr?.response?.data?.message || "ระบบขัดข้อง ไม่สามารถลบได้");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-4 p-4 md:p-6 ">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-brand-500">
            <Layers className="h-8 w-8" />
          </span>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-white/90">
            รายการบันทึกขึ้นรูปสินค้า (VAC)
          </h2>
        </div>
      </div>

      <div className={dt.wrapper}>
        {/* Search Bar */}
        <div onClick={() => setIsSearchExpanded((v) => !v)} className={dt.searchBar}>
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
            <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-5">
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

              {/* วันที่ผลิต (จาก - ถึง) */}
              <div className="space-y-2 sm:col-span-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  วันที่ผลิต (จาก - ถึง)
                </Label>
                <div className="flex items-center gap-2">
                  <DatePickerModal
                    value={tempSearch.startDate}
                    onSelect={(v) =>
                      setTempSearch((prev) => ({ ...prev, startDate: v }))
                    }
                    placeholder="จากวันที่"
                    maxDate={new Date()}
                  />
                  <span className="shrink-0 text-xs text-gray-400">-</span>
                  <DatePickerModal
                    value={tempSearch.endDate}
                    onSelect={(v) =>
                      setTempSearch((prev) => ({ ...prev, endDate: v }))
                    }
                    placeholder="ถึงวันที่"
                    maxDate={new Date()}
                  />
                </div>
              </div>

              {/* สถานะ */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  สถานะ
                </Label>
                <Select
                  value={tempSearch.status || "ALL"}
                  onValueChange={(v) =>
                    setTempSearch((prev) => ({
                      ...prev,
                      status: v === "ALL" ? "" : v,
                    }))
                  }
                >
                  <SelectTrigger className="focus:border-brand-500 w-full cursor-pointer rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition dark:border-gray-700 dark:bg-gray-900 dark:text-white">
                    <SelectValue placeholder="ทั้งหมด" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">ทั้งหมด</SelectItem>
                    {jobStatuses
                      .filter(
                        (s) =>
                          s.statusCode === "MAT_ISSUED" ||
                          s.statusCode === "IN_PRODUCTION" ||
                          s.statusCode === "COMPLETED",
                      )
                      .map((s) => (
                        <SelectItem key={s.statusCode} value={s.statusCode}>
                          {s.statusName}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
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
                <th className={`${dt.thCenter} w-12`}></th>
                <th className={`${dt.th} w-36`}>Job No.</th>
                <th className={dt.th}>รหัสสินค้า</th>
                <th className={`${dt.thCenter} w-32`}>รายการผลิต</th>
                <th className={`${dt.thCenter} w-44`}>สถานะ</th>
                <th className={`${dt.thCenter} w-20`}>จัดการ</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {isLoading ? (
                <TableLoader colSpan={6} />
              ) : error ? (
                <tr><td colSpan={6} className={dt.empty}><span className="text-error-500">{error}</span></td></tr>
              ) : groups.length > 0 ? (
                groups.map((group) => {
                  const isExpanded = expandedJobs[group.jobOrderId] ?? false;

                  return (
                    <React.Fragment key={group.jobOrderId}>
                      {/* Group Row */}
                      <tr className={`${dt.tr} ${isExpanded ? "bg-blue-50/50 dark:bg-blue-900/10" : ""}`}>
                        <td className={dt.tdCenter}>
                          <button
                            onClick={() => toggleExpand(group.jobOrderId)}
                            className="rounded-lg border border-transparent p-1 shadow-sm transition-all hover:border-gray-200 hover:bg-white dark:hover:border-gray-600 dark:hover:bg-gray-800"
                          >
                            {isExpanded ? (
                              <ChevronUp size={16} className="text-brand-600" />
                            ) : (
                              <ChevronDown size={16} className="text-gray-400" />
                            )}
                          </button>
                        </td>
                        <td className={dt.td}>
                          <span className="font-bold text-brand-600 dark:text-brand-400">{group.jobNo}</span>
                        </td>
                        <td className={dt.td}>
                          <div className="font-bold text-gray-800 dark:text-white/90">
                            {group.productCode}
                          </div>
                          <div className="text-[11px] italic text-gray-500 dark:text-gray-400">
                            รหัสย่อ : {group.shortCode}
                          </div>
                        </td>
                        <td className={dt.tdCenter}>
                          <span className="text-sm font-semibold italic text-gray-500 dark:text-gray-400">
                            {group.orderCount}
                          </span>
                        </td>
                        <td className={dt.tdCenter}>
                          <Badge
                            variant="light"
                            color={STATUS_COLOR[group.statusCode] ?? "info"}
                            size="sm"
                          >
                            {group.statusName}
                          </Badge>
                        </td>
                        <td className={dt.td}>
                          <div className="flex items-center justify-center">
                            {canCreate && group.statusCode !== "COMPLETED" && (
                              <button
                                title="เพิ่มบันทึกขึ้นรูป"
                                onClick={() => openCreateModal(group)}
                                className="flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-emerald-600 shadow-sm transition hover:border-emerald-600 hover:bg-emerald-600 hover:text-white active:scale-90 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400"
                              >
                                <Plus size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Detail Row */}
                      {isExpanded && (
                        <tr>
                          <td
                            colSpan={6}
                            className="bg-gray-50/30 px-8 py-4 dark:bg-gray-900/20"
                          >
                            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800/50">
                              <table className="w-full border-collapse text-left text-xs">
                                <thead className="bg-gray-900 text-white dark:bg-gray-950">
                                  <tr>
                                    <th className="w-16 px-6 py-2.5 text-center font-black uppercase">
                                      ลำดับ
                                    </th>
                                    <th className="px-6 py-2.5 text-center font-black uppercase">
                                      วันที่ผลิต
                                    </th>
                                    <th className="px-6 py-2.5 font-black uppercase">
                                      กะผลิต
                                    </th>
                                    <th className="px-6 py-2.5 font-black uppercase">
                                      เครื่องจักร
                                    </th>
                                    <th className="px-6 py-2.5 text-center font-black uppercase">
                                      จำนวนม้วน
                                    </th>
                                    <th className="w-20 px-6 py-2.5 text-center font-black">
                                      Tool
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 font-medium italic text-gray-600 dark:divide-gray-700 dark:text-gray-300">
                                  {group.orders.length > 0 ? (
                                    group.orders.map((order, idx) => (
                                      <tr
                                        key={order.id}
                                        className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/30"
                                      >
                                        <td className="px-6 py-3 text-center font-bold text-gray-400 dark:text-gray-500">
                                          {idx + 1}
                                        </td>
                                        <td className="px-6 py-3 text-center font-bold text-gray-800 dark:text-white/90">
                                          {formatDate(order.productionDate)}
                                        </td>
                                        <td className="px-6 py-3">
                                          <span className="font-bold text-gray-800 dark:text-white/90">
                                            {order.shift ?? "-"}
                                          </span>
                                          {order.startTime && order.endTime && (
                                            <span className="ml-2 text-gray-400">
                                              ({formatTime(order.startTime)} - {formatTime(order.endTime)})
                                            </span>
                                          )}
                                        </td>
                                        <td className="px-6 py-3 font-bold text-gray-800 dark:text-white/90">
                                          {order.machineCode}
                                        </td>
                                        <td className="px-6 py-3 text-center">
                                          <span className="rounded-full border border-orange-100 bg-orange-50 px-3 py-1 font-black text-orange-600 dark:border-orange-800 dark:bg-orange-900/20 dark:text-orange-400">
                                            {order.rollQtyTotal.toFixed(2)}
                                          </span>
                                        </td>
                                        <td className="px-6 py-3 text-center">
                                          <div className="flex items-center justify-center gap-2">
                                            {group.statusCode === "COMPLETED" ? (
                                              <button
                                                title="ดูบันทึกขึ้นรูป (อ่านอย่างเดียว)"
                                                onClick={() => router.push(`/production/molding/${order.id}`)}
                                                className="flex items-center justify-center rounded-lg border border-gray-200 bg-gray-50 p-2 text-gray-600 shadow-sm transition hover:border-gray-600 hover:bg-gray-600 hover:text-white active:scale-90 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-400"
                                              >
                                                <Search size={14} />
                                              </button>
                                            ) : (
                                              <>
                                                {canEdit && (
                                                  <button
                                                    title="แก้ไขบันทึกขึ้นรูป"
                                                    onClick={() => router.push(`/production/molding/${order.id}`)}
                                                    className="flex items-center justify-center rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-600 shadow-sm transition hover:border-blue-600 hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                                                  >
                                                    <Edit2 size={14} />
                                                  </button>
                                                )}
                                                {canDelete && (
                                                  <button
                                                    title="ลบรายการขึ้นรูป"
                                                    onClick={() => handleDeleteClick(order.id, group.jobNo)}
                                                    className="flex items-center justify-center rounded-lg border border-red-200 bg-red-50 p-2 text-red-600 shadow-sm transition hover:border-red-600 hover:bg-red-600 hover:text-white active:scale-90 dark:border-red-800 dark:bg-red-900/30 dark:text-red-400"
                                                  >
                                                    <Trash2 size={14} />
                                                  </button>
                                                )}
                                              </>
                                            )}
                                          </div>
                                        </td>
                                      </tr>
                                    ))
                                  ) : (
                                    <tr>
                                      <td
                                        colSpan={6}
                                        className="px-6 py-6 text-center text-gray-400 not-italic dark:text-gray-500"
                                      >
                                        ยังไม่มีรายการผลิต
                                      </td>
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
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

      {/* Create Molding Modal */}
      {selectedJobOrder && (
        <CreateMoldingModal
          jobOrder={selectedJobOrder}
          onClose={() => setSelectedJobOrder(null)}
          onCreated={(productionOrderId) => {
            router.push(`/production/molding/${productionOrderId}`);
            setSelectedJobOrder(null);
          }}
        />
      )}

      {/* Delete Production Order Confirm */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => !deleteLoading && setDeleteTarget(null)}
        showCloseButton={false}
        className="max-w-md"
        disableClickOutside={true}
      >
        <div className="p-6">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-900/20 dark:text-red-400">
            <Trash2 size={32} />
          </div>
          <h3 className="mb-2 text-center text-lg font-bold text-slate-800 dark:text-white">
            ยืนยันการลบรายการขึ้นรูป?
          </h3>
          <p className="mb-4 text-center text-sm text-slate-500 dark:text-gray-400">
            จะลบรายการขึ้นรูปของ Job{" "}
            <span className="font-bold text-red-600">{deleteTarget?.jobNo}</span>
            {deleteInfo ? (
              <>
                {" "}พร้อมม้วนทั้งหมด{" "}
                <span className="font-bold">{deleteInfo.rollCount}</span> ม้วน
              </>
            ) : null}{" "}
            อย่างถาวร
          </p>

          {deleteInfo?.hasDownstream && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-400">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <span>
                งานนี้มีข้อมูลขั้นถัดไปแล้ว (ตัด / แกะ / เข้าคลัง) การลบอาจกระทบข้อมูลที่เกี่ยวข้อง
              </span>
            </div>
          )}

          <label className="mb-1 block text-xs font-bold text-gray-600 dark:text-gray-400">
            พิมพ์ Job No.{" "}
            <span className="font-mono text-red-600">{deleteTarget?.jobNo}</span>{" "}
            เพื่อยืนยัน
          </label>
          <Input
            value={confirmJobNo}
            onChange={(e) => setConfirmJobNo(e.target.value)}
            placeholder="ระบุ Job No."
            className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              onClick={() => setDeleteTarget(null)}
              disabled={deleteLoading}
              className={`${btn.base} ${btn.md} ${btn.secondary} w-full`}
            >
              ยกเลิก
            </button>
            <button
              onClick={handleDeleteConfirm}
              disabled={deleteLoading || confirmJobNo.trim() !== deleteTarget?.jobNo}
              className={`${btn.base} ${btn.md} ${btn.danger} w-full`}
            >
              {deleteLoading ? "กำลังลบ..." : "ลบถาวร"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
