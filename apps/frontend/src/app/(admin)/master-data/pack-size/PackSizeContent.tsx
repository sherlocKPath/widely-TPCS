"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { usePathname } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import {
  PlusIcon,
  PencilIcon,
  TrashBinIcon,
  CloseIcon,
} from "@/icons";
import Pagination from "@/components/ui/pagination/Pagination";
import TableLoader from "@/components/ui/TableLoader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Package, RotateCcw, Search, ChevronUp, ChevronsUpDown, ChevronDown, Info, ArrowUpDown, X } from "lucide-react";
import { usePermission } from "@/hooks/usePermission";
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
} from "@/components/ui/popover";
import MobileSearchSelect from "@/components/ui/MobileSearchSelect";
import { packSizeService } from "@/services/packSizeService";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import type { ApiResponse } from "@/types/auth";
import type {
  ProductOption,
  PackSizeListItem,
  CreatePackSizeRequest,
  UpdatePackSizeRequest,
  PackSizeUsage,
} from "@/types/packSize";
import { toast } from "sonner";
import { validatePackSizeCode } from "@/lib/validationForm";

const ITEMS_PER_PAGE = 8;

const EMPTY_FORM: CreatePackSizeRequest = {
  productCode: "",
  packSizeCode: "",
  packSizeDesc: "",
  amount: null,
  packAmount: null,
};

type PackSizeFilters = { productCode: string; packSizeCode: string };
const EMPTY_PACK_SIZE_FILTERS: PackSizeFilters = { productCode: "", packSizeCode: "" };

function readUrlState(): { page: number; filters: PackSizeFilters } {
  if (typeof window === "undefined") {
    return { page: 1, filters: EMPTY_PACK_SIZE_FILTERS };
  }
  const params = new URLSearchParams(window.location.search);
  const page = Math.max(1, parseInt(params.get("page") || "1", 10) || 1);
  return {
    page,
    filters: {
      productCode: params.get("productCode") || "",
      packSizeCode: params.get("packSizeCode") || "",
    },
  };
}

export default function PackSizeContent() {
  const pathname = usePathname();
  const { canCreate, canEdit, canDelete } = usePermission("/master-data/pack-size");
  const [packSizeList, setPackSizeList] = useState<PackSizeListItem[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(() => readUrlState().page);
  const [expandedProducts, setExpandedProducts] = useState<Record<string, boolean>>({});

  // Search
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<PackSizeFilters>(
    () => readUrlState().filters,
  );
  const [searchProductCode, setSearchProductCode] = useState(appliedFilters.productCode);
  const [searchPackSizeCode, setSearchPackSizeCode] = useState(appliedFilters.packSizeCode);

  useEffect(() => {
    const params = new URLSearchParams();
    if (currentPage > 1) params.set("page", String(currentPage));
    if (appliedFilters.productCode)
      params.set("productCode", appliedFilters.productCode);
    if (appliedFilters.packSizeCode)
      params.set("packSizeCode", appliedFilters.packSizeCode);
    const qs = params.toString();
    const newUrl = qs ? `${pathname}?${qs}` : pathname;
    const current = window.location.pathname + window.location.search;
    if (current !== newUrl) {
      window.history.replaceState(null, "", newUrl);
    }
  }, [currentPage, appliedFilters, pathname]);

  // Create
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPackSize, setNewPackSize] = useState<CreatePackSizeRequest>(EMPTY_FORM);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");
  const [productPopoverOpen, setProductPopoverOpen] = useState(false);
  const [modalProductSearch, setModalProductSearch] = useState("");

  // Edit
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTarget, setEditTarget] = useState<PackSizeListItem | null>(null);
  const [editForm, setEditForm] = useState<UpdatePackSizeRequest>({});
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PackSizeListItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Usages (shown after a failed delete due to FK references)
  const [showUsagesModal, setShowUsagesModal] = useState(false);
  const [usages, setUsages] = useState<PackSizeUsage[]>([]);
  const [usagesLoading, setUsagesLoading] = useState(false);

  const handleViewUsagesClick = async () => {
    if (!deleteTarget) return;
    setShowUsagesModal(true);
    setUsagesLoading(true);
    try {
      const res = await packSizeService.getUsages(deleteTarget.id);
      setUsages(res.data.success && res.data.data ? res.data.data : []);
    } catch {
      setUsages([]);
    } finally {
      setUsagesLoading(false);
    }
  };

  const formatUsageDate = (iso: string): string => {
    const parts = iso.split("-");
    if (parts.length < 3) return iso;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  };

  // ---- Fetch ----
  const fetchPackSizes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await packSizeService.getAll();
      if (res.data.success && res.data.data) {
        setPackSizeList(res.data.data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      const res = await packSizeService.getProducts();
      if (res.data.success && res.data.data) {
        setProducts(res.data.data);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchPackSizes();
    fetchProducts();
  }, [fetchPackSizes, fetchProducts]);

  // ---- Filter ----
  const filteredList = useMemo(() => {
    let result = packSizeList;
    if (appliedFilters.productCode) {
      const t = appliedFilters.productCode.toLowerCase();
      result = result.filter((p) =>
        p.productCode.toLowerCase().includes(t) ||
        (p.productName ?? "").toLowerCase().includes(t),
      );
    }
    if (appliedFilters.packSizeCode) {
      const t = appliedFilters.packSizeCode.toLowerCase();
      result = result.filter((p) =>
        (p.packSizeCode ?? "").toLowerCase().includes(t) ||
        (p.packSizeDesc ?? "").toLowerCase().includes(t),
      );
    }
    return result;
  }, [packSizeList, appliedFilters]);

  const groupedList = useMemo(() => {
    const groups: Record<string, PackSizeListItem[]> = {};
    filteredList.forEach((item) => {
      const key = item.productCode;
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(item);
    });

    return Object.keys(groups).map((key) => {
      const items = groups[key];
      const firstItem = items[0];
      return {
        productCode: firstItem.productCode,
        productName: firstItem.productName,
        productShortName: firstItem.productShortName,
        items,
      };
    });
  }, [filteredList]);

  const totalPages = Math.max(1, Math.ceil(groupedList.length / ITEMS_PER_PAGE));
  const paginatedGroups = groupedList.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  const toggleExpand = (productCode: string) => {
    setExpandedProducts((prev) => ({
      ...prev,
      [productCode]: !prev[productCode],
    }));
  };

  // ---- Search Handlers ----
  const handleSearch = () => {
    setAppliedFilters({ productCode: searchProductCode, packSizeCode: searchPackSizeCode });
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setSearchProductCode("");
    setSearchPackSizeCode("");
    setAppliedFilters({ productCode: "", packSizeCode: "" });
    setCurrentPage(1);
  };

  // ---- Create Handler ----
  const handleCreate = async () => {
    if (!newPackSize.productCode) {
      setCreateError("กรุณาเลือกรหัสสินค้า");
      return;
    }

    // Validate pack size code
    const codeErr = validatePackSizeCode(newPackSize.packSizeCode);
    if (codeErr) { setCreateError(codeErr); return; }

    // Validate amount (required)
    if (newPackSize.amount == null || newPackSize.amount <= 0) {
      setCreateError("กรุณากรอกจำนวนชิ้นต่อแพ็ค (แกะ)");
      return;
    }

    // Validate packAmount (required)
    if (newPackSize.packAmount == null || newPackSize.packAmount <= 0) {
      setCreateError("กรุณากรอกจำนวนชิ้นต่อแพ็ค (เข้าคลัง)");
      return;
    }

    try {
      setCreateLoading(true);
      setCreateError("");
      const res = await packSizeService.create(newPackSize);
      if (res.data.success) {
        setShowCreateModal(false);
        setNewPackSize(EMPTY_FORM);
        fetchPackSizes();
        toast.success("เพิ่ม Pack Size สำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      const msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการบันทึกข้อมูล";
      setCreateError(msg);
      toast.error(msg);
    } finally {
      setCreateLoading(false);
    }
  };

  // ---- Edit Handlers ----
  const handleEditClick = (item: PackSizeListItem) => {
    setEditTarget(item);
    setEditForm({
      packSizeCode: item.packSizeCode ?? "",
      packSizeDesc: item.packSizeDesc ?? "",
      amount: item.amount,
      packAmount: item.packAmount,
    });
    setEditError("");
    setShowEditModal(true);
  };

  const handleEditSave = async () => {
    if (!editTarget) return;

    // Validate pack size code
    const codeErr = validatePackSizeCode(editForm.packSizeCode ?? "");
    if (codeErr) { setEditError(codeErr); return; }

    // Validate amount (required)
    if (editForm.amount == null || editForm.amount <= 0) {
      setEditError("กรุณากรอกจำนวนชิ้นต่อแพ็ค (แกะ)");
      return;
    }

    // Validate packAmount (required)
    if (editForm.packAmount == null || editForm.packAmount <= 0) {
      setEditError("กรุณากรอกจำนวนชิ้นต่อแพ็ค (เข้าคลัง)");
      return;
    }

    try {
      setEditLoading(true);
      setEditError("");
      const res = await packSizeService.update(editTarget.id, editForm);
      if (res.data.success) {
        setShowEditModal(false);
        setEditTarget(null);
        fetchPackSizes();
        toast.success("แก้ไขข้อมูล Pack Size สำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      const msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการแก้ไขข้อมูล";
      setEditError(msg);
      toast.error(msg);
    } finally {
      setEditLoading(false);
    }
  };

  // ---- Delete Handlers ----
  const handleDeleteClick = (item: PackSizeListItem) => {
    setDeleteTarget(item);
    setDeleteError("");
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteLoading(true);
      setDeleteError("");
      const res = await packSizeService.delete(deleteTarget.id);
      if (res.data.success) {
        setShowDeleteModal(false);
        setDeleteTarget(null);
        fetchPackSizes();
        toast.success("ลบ Pack Size สำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      const msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการลบ";
      setDeleteError(msg);
      toast.error(msg);
    } finally {
      setDeleteLoading(false);
    }
  };

  // ---- Helpers ----
  const selectedProduct = products.find((p) => p.productCode === newPackSize.productCode);

  const filteredProductsForSelect = useMemo(() => {
    if (!modalProductSearch) return products;
    const term = modalProductSearch.toLowerCase();
    return products.filter(
      (p) =>
        p.productCode.toLowerCase().includes(term) ||
        (p.productName ?? "").toLowerCase().includes(term) ||
        (p.productShortName ?? "").toLowerCase().includes(term)
    );
  }, [products, modalProductSearch]);

  return (
    <div className="space-y-4 p-4 md:p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-brand-500">
            <Package className="h-8 w-8" fill="currentColor" stroke="white" strokeWidth={1.5} />
          </span>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-white/90">
            จัดการข้อมูล Pack Size
          </h2>
        </div>
        {canCreate && (
          <button
            onClick={() => {
              setCreateError("");
              setNewPackSize(EMPTY_FORM);
              setModalProductSearch("");
              setProductPopoverOpen(false);
              setShowCreateModal(true);
            }}
            className="bg-brand-500 hover:bg-brand-600 flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-md transition active:scale-95"
          >
            <PlusIcon />
            <span>เพิ่ม Pack Size</span>
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className={dt.wrapper}>
        {/* Search Bar */}
        <div
          onClick={() => setIsSearchExpanded(!isSearchExpanded)}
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

        {/* Search Form */}
        {isSearchExpanded && (
          <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }} className={dt.searchForm}>
            <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">รหัสสินค้า / ชื่อสินค้า</Label>
                <Input
                  value={searchProductCode}
                  onChange={(e) => setSearchProductCode(e.target.value)}
                  type="text"
                  placeholder="ระบุรหัสหรือชื่อสินค้า"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-600 dark:text-gray-400">รหัส Pack / คำอธิบาย</Label>
                <Input
                  value={searchPackSizeCode}
                  onChange={(e) => setSearchPackSizeCode(e.target.value)}
                  type="text"
                  placeholder="ระบุรหัสหรือคำอธิบาย Pack Size"
                  className="focus:border-brand-500 focus:ring-brand-500 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none transition focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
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
                <th className={`${dt.thCenter} w-16`}>ลำดับ</th>
                <th className={dt.th}>รหัสสินค้า / ชื่อสินค้า</th>
                <th className={`${dt.thCenter}`}>จำนวน (รายการ)</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {loading ? (
                <TableLoader colSpan={4} />
              ) : paginatedGroups.length === 0 ? (
                <tr>
                  <td colSpan={4} className={dt.empty}>
                    ไม่พบข้อมูล Pack Size
                  </td>
                </tr>
              ) : (
                paginatedGroups.map((group, index) => {
                  const isExpanded = expandedProducts[group.productCode] ?? false;
                  return (
                    <React.Fragment key={group.productCode}>
                      <tr className={`${dt.tr} ${isExpanded ? "bg-blue-50/50 dark:bg-blue-900/10" : ""}`}>
                        <td className={dt.tdCenter}>
                          <button
                            onClick={() => toggleExpand(group.productCode)}
                            className="rounded-lg border border-transparent p-1 shadow-sm transition-all hover:border-gray-200 hover:bg-white dark:hover:border-gray-600 dark:hover:bg-gray-800"
                          >
                            {isExpanded ? (
                              <ChevronUp size={16} className="text-brand-600" />
                            ) : (
                              <ChevronDown size={16} className="text-gray-400" />
                            )}
                          </button>
                        </td>
                        <td className={dt.tdCenter}>
                          <span className="font-bold text-gray-400">
                            {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                          </span>
                        </td>
                        <td className={dt.td}>
                          <div className="font-bold text-blue-700 dark:text-blue-400">
                            {group.productCode}
                          </div>
                          {group.productName && group.productName !== group.productCode && (
                            <div className="text-[11px] italic text-gray-500 dark:text-gray-400">
                              {group.productName}
                            </div>
                          )}
                          {group.productShortName && (
                            <div className="text-[10px] text-gray-400 dark:text-gray-500">
                              ({group.productShortName})
                            </div>
                          )}
                        </td>
                        <td className={dt.tdCenter}>
                          <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 font-bold text-blue-600 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                            {group.items.length}
                          </span>
                        </td>
                      </tr>

                      {/* Expanded Detail Row */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={4} className="bg-gray-50/30 px-8 py-4 dark:bg-gray-900/20">
                            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800/50">
                              <table className="w-full border-collapse text-left text-xs">
                                <thead className="bg-gray-900 text-white dark:bg-gray-950">
                                  <tr>
                                    <th className="w-24 px-6 py-2.5 text-center font-black uppercase">
                                      ลำดับที่
                                    </th>
                                    <th className="px-6 py-2.5 font-black uppercase">
                                      รหัส Pack
                                    </th>
                                    <th className="px-6 py-2.5 font-black uppercase">
                                      คำอธิบาย
                                    </th>
                                    <th className="px-6 py-2.5 text-center font-black uppercase">
                                      จำนวน (แกะ)
                                    </th>
                                    <th className="px-6 py-2.5 text-center font-black uppercase">
                                      จำนวน (เข้าคลัง)
                                    </th>
                                    <th className="w-24 px-6 py-2.5 text-center font-black uppercase">
                                      จัดการ
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 font-medium text-gray-600 dark:divide-gray-700 dark:text-gray-300">
                                  {group.items.map((item, idx) => (
                                    <tr key={item.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/30">
                                      <td className="px-6 py-3 text-center font-bold text-gray-400 dark:text-gray-500">
                                        {idx + 1}
                                      </td>
                                      <td className="px-6 py-3 font-bold text-gray-800 dark:text-white/90">
                                        {item.packSizeCode ?? "-"}
                                      </td>
                                      <td className="px-6 py-3">
                                        {item.packSizeDesc ?? "-"}
                                      </td>
                                      <td className="px-6 py-3 text-center font-black text-orange-600 dark:text-orange-400">
                                        {item.amount ?? "-"}
                                      </td>
                                      <td className="px-6 py-3 text-center font-black text-green-600 dark:text-green-400">
                                        {item.packAmount ?? "-"}
                                      </td>
                                      <td className="px-6 py-3">
                                        <div className="flex justify-center space-x-2">
                                          {canEdit && (
                                            <button
                                              onClick={() => handleEditClick(item)}
                                              className="rounded-lg border border-blue-200 bg-blue-50 p-1.5 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-700 dark:bg-blue-900/30"
                                              title="แก้ไข"
                                            >
                                              <PencilIcon />
                                            </button>
                                          )}
                                          {canDelete && (
                                            <button
                                              onClick={() => handleDeleteClick(item)}
                                              className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90 dark:border-red-700 dark:bg-red-900/30"
                                              title="ลบ"
                                            >
                                              <TrashBinIcon />
                                            </button>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={groupedList.length}
          pageSize={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* ── Create Modal ── */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        showCloseButton={false}
        disableClickOutside={true}
        className="max-w-lg"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Package className="h-5 w-5" />
            <h3 className="text-lg font-black tracking-tight">
              เพิ่ม Pack Size ใหม่
            </h3>
          </div>
          <button
            onClick={() => setShowCreateModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/10"
          >
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-8">
          {/* Product Code — Searchable Dropdown (Popover + Command) */}
          <div className={form.field}>
            <Label className={form.label}>รหัสสินค้า<span className="text-black-500">*</span></Label>
            <MobileSearchSelect
              open={productPopoverOpen}
              onOpenChange={setProductPopoverOpen}
              value={newPackSize.productCode}
              placeholder="-- ค้นหาและเลือกรหัสสินค้า --"
              searchPlaceholder="พิมพ์เพื่อค้นหารหัสหรือชื่อสินค้า..."
              searchValue={modalProductSearch}
              onSearchChange={setModalProductSearch}
              isLoading={false}
              contentClassName="w-[420px] p-0"
            >
              {filteredProductsForSelect.map((p) => (
                <CommandItem
                  key={p.productCode}
                  value={`${p.productCode} ${p.productName} ${p.productShortName ?? ""}`}
                  onSelect={() => {
                    setNewPackSize({ ...newPackSize, productCode: p.productCode });
                    setCreateError("");
                    setProductPopoverOpen(false);
                  }}
                >
                  <span className="font-bold text-blue-700 dark:text-blue-400">
                    {p.productCode}
                  </span>
                  <span className="ml-2 text-sm text-slate-500 dark:text-slate-400">
                    {p.productName}
                  </span>
                  {p.productShortName && (
                    <span className="ml-1 text-xs text-slate-400">
                      ({p.productShortName})
                    </span>
                  )}
                </CommandItem>
              ))}
            </MobileSearchSelect>
            {selectedProduct && (
              <div className="mt-2 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 dark:border-blue-800 dark:bg-blue-900/20">
                <p className="text-sm font-semibold text-blue-800 dark:text-blue-300">
                  {selectedProduct.productName}
                </p>
                {selectedProduct.productShortName && (
                  <p className="mt-0.5 text-xs italic text-blue-500 dark:text-blue-400">
                    รหัสย่อ: {selectedProduct.productShortName}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className={form.field}>
            <Label className={form.label}>รหัส Pack Size<span className="text-black-500">*</span></Label>
            <Input
              type="text"
              value={newPackSize.packSizeCode}
              onChange={(e) => {
                const filtered = e.target.value.toUpperCase().replace(/[^A-Z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/? ]/g, "");
                setNewPackSize({ ...newPackSize, packSizeCode: filtered });
              }}
              placeholder="ตัวอย่าง : 12-PKG"
              className={form.input}
            />
            <div className="mt-1.5 flex items-start gap-1.5 text-blue-500 dark:text-blue-400">
              <Info className="h-4 w-4 mt-0.5 shrink-0" />
              <span className="text-[11px] font-medium leading-tight sm:text-xs">
                อนุญาตเฉพาะตัวอักษรภาษาอังกฤษพิมพ์ใหญ่ ตัวเลข และเครื่องหมายพิเศษ
                <br />
                <span className="font-normal opacity-90">(! @ # $ % ^ & * ( ) _ + - = [ ] {"{"} {"}"} ; &apos; : &quot; \ | , . &lt; &gt; / ?)</span>
              </span>
            </div>
          </div>

          <div className={form.field}>
            <Label className={form.label}>คำอธิบาย Pack Size</Label>
            <Input
              type="text"
              value={newPackSize.packSizeDesc}
              onChange={(e) => setNewPackSize({ ...newPackSize, packSizeDesc: e.target.value })}
              placeholder="ตัวอย่าง : กล่อง 500ml 12ชิ้น/แพ็ค"
              className={form.input}
            />
          </div>

          <div className={form.field}>
            <Label className={form.label}>จำนวนชิ้น/แพ็ค<span className="text-black-500">*</span> (แกะ)</Label>
            <Input
              type="number"
              min={1}
              value={newPackSize.amount ?? ""}
              onChange={(e) =>
                setNewPackSize({
                  ...newPackSize,
                  amount: e.target.value ? parseInt(e.target.value) : null,
                })
              }
              placeholder="ตัวอย่าง : 12"
              className={form.input}
            />
          </div>

          <div className={form.field}>
            <Label className={form.label}>จำนวนชิ้น/แพ็ค<span className="text-black-500">*</span> (เข้าคลัง)</Label>
            <Input
              type="number"
              min={1}
              value={newPackSize.packAmount ?? ""}
              onChange={(e) =>
                setNewPackSize({
                  ...newPackSize,
                  packAmount: e.target.value ? parseInt(e.target.value) : null,
                })
              }
              placeholder="ตัวอย่าง : 12"
              className={form.input}
            />
          </div>

          {createError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
              {createError}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
          <button
            onClick={() => setShowCreateModal(false)}
            className={`${btn.base} ${btn.md} ${btn.secondary} flex-1 uppercase`}
          >
            ยกเลิก
          </button>
          <button
            onClick={handleCreate}
            disabled={createLoading || !newPackSize.productCode || !newPackSize.packSizeCode.trim() || newPackSize.amount == null || newPackSize.amount <= 0 || newPackSize.packAmount == null || newPackSize.packAmount <= 0}
            className={`${btn.base} ${btn.md} ${btn.primary} flex-1 uppercase`}
          >
            <span>{createLoading ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</span>
          </button>
        </div>
      </Modal>

      {/* ── Edit Modal ── */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        showCloseButton={false}
        disableClickOutside={true}
        className="max-w-lg"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Package className="h-5 w-5" />
            <h3 className="text-lg font-black tracking-tight">
              แก้ไขข้อมูล Pack Size
            </h3>
          </div>
          <button
            onClick={() => setShowEditModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/10"
          >
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-8">
          {/* ProductCode — read-only */}
          <div className={form.field}>
            <Label className={form.label}>รหัสสินค้า<span className="text-red-500">*</span></Label>
            <Input
              type="text"
              value={editTarget?.productCode ?? ""}
              disabled
              className="cursor-not-allowed opacity-60"
            />
            {editTarget?.productName && (
              <div className="mt-2 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 dark:border-blue-800 dark:bg-blue-900/20">
                <p className="text-sm font-semibold text-blue-800 dark:text-blue-300">
                  {editTarget.productName}
                </p>
                {editTarget.productShortName && (
                  <p className="mt-0.5 text-xs italic text-blue-500 dark:text-blue-400">
                    รหัสย่อ: {editTarget.productShortName}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className={form.field}>
            <Label className={form.label}>รหัส Pack Size<span className="text-red-500">*</span></Label>
            <Input
              type="text"
              value={editForm.packSizeCode ?? ""}
              onChange={(e) => {
                const filtered = e.target.value.toUpperCase().replace(/[^A-Z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/? ]/g, "");
                setEditForm({ ...editForm, packSizeCode: filtered });
              }}
              placeholder="ตัวอย่าง : 12-PKG"
              className={form.input}
              autoFocus
            />
            <div className="mt-1.5 flex items-start gap-1.5 text-blue-500 dark:text-blue-400">
              <Info className="h-4 w-4 mt-0.5 shrink-0" />
              <span className="text-[11px] font-medium leading-tight sm:text-xs">
                อนุญาตเฉพาะตัวอักษรภาษาอังกฤษพิมพ์ใหญ่ ตัวเลข และเครื่องหมายพิเศษ
                <br />
                <span className="font-normal opacity-90">(! @ # $ % ^ & * ( ) _ + - = [ ] {"{"} {"}"} ; &apos; : &quot; \ | , . &lt; &gt; / ?)</span>
              </span>
            </div>
          </div>

          <div className={form.field}>
            <Label className={form.label}>คำอธิบาย Pack Size</Label>
            <Input
              type="text"
              value={editForm.packSizeDesc ?? ""}
              onChange={(e) => setEditForm({ ...editForm, packSizeDesc: e.target.value })}
              placeholder="ตัวอย่าง : กล่อง 500ml 12ชิ้น/แพ็ค"
              className={form.input}
            />
          </div>

          <div className={form.field}>
            <Label className={form.label}>จำนวนชิ้น/แพ็ค<span className="text-red-500">*</span> (แกะ)</Label>
            <Input
              type="number"
              min={1}
              value={editForm.amount ?? ""}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  amount: e.target.value ? parseInt(e.target.value) : null,
                })
              }
              className={form.input}
            />
          </div>

          <div className={form.field}>
            <Label className={form.label}>จำนวนชิ้น/แพ็ค<span className="text-red-500">*</span> (เข้าคลัง)</Label>
            <Input
              type="number"
              min={1}
              value={editForm.packAmount ?? ""}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  packAmount: e.target.value ? parseInt(e.target.value) : null,
                })
              }
              className={form.input}
            />
          </div>

          {editError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
              {editError}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
          <button
            onClick={() => setShowEditModal(false)}
            className={`${btn.base} ${btn.md} ${btn.secondary} flex-1 uppercase`}
          >
            ยกเลิก
          </button>
          <button
            onClick={handleEditSave}
            disabled={editLoading || !(editForm.packSizeCode ?? "").trim() || editForm.amount == null || editForm.amount <= 0 || editForm.packAmount == null || editForm.packAmount <= 0}
            className={`${btn.base} ${btn.md} ${btn.primary} flex-1 uppercase`}
          >
            <span>{editLoading ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</span>
          </button>
        </div>
      </Modal>

      {/* ── Delete Modal ── */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        showCloseButton={false}
        disableClickOutside={true}
        className="max-w-sm"
      >
        <div className="p-6">
          <h3 className="mb-2 text-lg font-bold text-slate-800 dark:text-white">
            ยืนยันการลบ Pack Size
          </h3>
          <p className="text-sm text-slate-500 dark:text-gray-400">
            คุณต้องการลบ Pack Size{" "}
            <span className="font-bold text-red-600">
              {deleteTarget?.packSizeCode ?? deleteTarget?.productCode}
            </span>{" "}
            ของสินค้า{" "}
            <span className="font-bold text-slate-700 dark:text-white">
              {deleteTarget?.productCode}
            </span>{" "}
            หรือไม่?
          </p>
          {deleteError && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
              <div>{deleteError}</div>
              <button
                onClick={handleViewUsagesClick}
                className="mt-2 inline-flex items-center gap-1 rounded-md border border-red-300 bg-white px-2.5 py-1 text-xs font-bold text-red-600 transition hover:bg-red-100 dark:border-red-700 dark:bg-red-900/30 dark:text-red-300"
              >
                <Info size={12} />
                ดูข้อมูล
              </button>
            </div>
          )}
          <div className="mt-6 flex space-x-3">
            <button
              onClick={() => setShowDeleteModal(false)}
              className={`${btn.base} ${btn.md} ${btn.secondary} w-full`}
            >
              ยกเลิก
            </button>
            <button
              onClick={handleDeleteConfirm}
              disabled={deleteLoading}
              className={`${btn.base} ${btn.md} ${btn.danger} w-full`}
            >
              {deleteLoading ? "กำลังลบ..." : "ลบ"}
            </button>
          </div>
        </div>
      </Modal>

      {/* ── Usages Modal ── */}
      <Modal
        isOpen={showUsagesModal}
        onClose={() => setShowUsagesModal(false)}
        showCloseButton={false}
        className="max-w-2xl"
      >
        <div className="p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                รายการที่ใช้งาน Pack Size{" "}
                <span className="text-red-600">
                  {deleteTarget?.packSizeCode ?? deleteTarget?.productCode}
                </span>
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-gray-400">
                สินค้า {deleteTarget?.productCode}
              </p>
            </div>
            <button
              onClick={() => setShowUsagesModal(false)}
              className="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 dark:hover:bg-gray-800"
              title="ปิด"
            >
              <X size={18} />
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-white/[0.05]">
                <tr>
                  <th className="px-3 py-2.5 text-left text-xs font-bold text-gray-600 dark:text-gray-300">
                    วันที่แกะ
                  </th>
                  <th className="px-3 py-2.5 text-left text-xs font-bold text-gray-600 dark:text-gray-300">
                    กะ
                  </th>
                  <th className="px-3 py-2.5 text-left text-xs font-bold text-gray-600 dark:text-gray-300">
                    Job No.
                  </th>
                  <th className="px-3 py-2.5 text-left text-xs font-bold text-gray-600 dark:text-gray-300">
                    รหัสสินค้า
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-bold text-gray-600 dark:text-gray-300">
                    จำนวน (ห่อ)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {usagesLoading ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-sm text-gray-400">
                      กำลังโหลด...
                    </td>
                  </tr>
                ) : usages.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-sm text-gray-400">
                      ไม่พบข้อมูล
                    </td>
                  </tr>
                ) : (
                  usages.map((u) => (
                    <tr key={u.demoldId}>
                      <td className="px-3 py-2.5 text-gray-700 dark:text-gray-300">
                        {formatUsageDate(u.demoldDate)}
                      </td>
                      <td className="px-3 py-2.5 text-gray-700 dark:text-gray-300">
                        {u.shiftName ?? "-"}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-blue-600 dark:text-blue-400">
                        {u.jobNo ?? "-"}
                      </td>
                      <td className="px-3 py-2.5 text-gray-700 dark:text-gray-300">
                        {u.productCode}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-gray-700 dark:text-gray-300">
                        {u.totalQty.toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => setShowUsagesModal(false)}
              className={`${btn.base} ${btn.md} ${btn.secondary}`}
            >
              ปิด
            </button>
          </div>
        </div>
      </Modal>

    </div>
  );
}
