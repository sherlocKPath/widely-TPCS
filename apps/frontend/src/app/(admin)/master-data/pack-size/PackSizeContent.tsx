"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Modal } from "@/components/ui/modal";
import {
  PlusIcon,
  PencilIcon,
  TrashBinIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  CloseIcon,
} from "@/icons";
import { Package, RotateCcw, Search, ChevronUp, ChevronsUpDown } from "lucide-react";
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
} from "@/types/packSize";
import { useToast } from "@/hooks/useToast";
import { ToastContainer } from "@/components/ui/toast/ToastContainer";

const ITEMS_PER_PAGE = 8;

const EMPTY_FORM: CreatePackSizeRequest = {
  productCode: "",
  packSizeCode: "",
  packSizeDesc: "",
  amount: null,
};

export default function PackSizeContent() {
  const { toasts, showToast, removeToast } = useToast();

  const [packSizeList, setPackSizeList] = useState<PackSizeListItem[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  // Search
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchProductCode, setSearchProductCode] = useState("");
  const [searchPackSizeCode, setSearchPackSizeCode] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({
    productCode: "",
    packSizeCode: "",
  });

  // Create
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPackSize, setNewPackSize] = useState<CreatePackSizeRequest>(EMPTY_FORM);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");
  const [productPopoverOpen, setProductPopoverOpen] = useState(false);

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

  const totalPages = Math.max(1, Math.ceil(filteredList.length / ITEMS_PER_PAGE));
  const paginatedList = filteredList.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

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
    try {
      setCreateLoading(true);
      setCreateError("");
      const res = await packSizeService.create(newPackSize);
      if (res.data.success) {
        setShowCreateModal(false);
        setNewPackSize(EMPTY_FORM);
        fetchPackSizes();
        showToast("success", "เพิ่ม Pack Size สำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      const msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการบันทึกข้อมูล";
      setCreateError(msg);
      showToast("error", msg);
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
    });
    setEditError("");
    setShowEditModal(true);
  };

  const handleEditSave = async () => {
    if (!editTarget) return;
    try {
      setEditLoading(true);
      setEditError("");
      const res = await packSizeService.update(editTarget.id, editForm);
      if (res.data.success) {
        setShowEditModal(false);
        setEditTarget(null);
        fetchPackSizes();
        showToast("success", "แก้ไขข้อมูล Pack Size สำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      const msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการแก้ไขข้อมูล";
      setEditError(msg);
      showToast("error", msg);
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
        showToast("success", "ลบ Pack Size สำเร็จ");
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: ApiResponse<object> } };
      const msg = axiosErr.response?.data?.message || "เกิดข้อผิดพลาดในการลบ";
      setDeleteError(msg);
      showToast("error", msg);
    } finally {
      setDeleteLoading(false);
    }
  };

  // ---- Helpers ----
  const selectedProduct = products.find((p) => p.productCode === newPackSize.productCode);

  return (
    <div className="space-y-4 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
        <div className="flex items-center space-x-2">
          <span className="text-brand-500">
            <Package className="h-6 w-6" />
          </span>
          <h1 className="text-xl font-semibold text-slate-700 dark:text-white/90">
            จัดการข้อมูล Pack Size (Item Pack Size)
          </h1>
        </div>
        <button
          onClick={() => {
            setCreateError("");
            setNewPackSize(EMPTY_FORM);
            setProductPopoverOpen(false);
            setShowCreateModal(true);
          }}
          className={`${btn.base} ${btn.md} ${btn.primary} uppercase`}
        >
          <PlusIcon />
          <span>เพิ่ม Pack Size</span>
        </button>
      </div>

      {/* Main Content */}
      <div className={dt.wrapper}>
        {/* Search Bar */}
        <div
          onClick={() => setIsSearchExpanded(!isSearchExpanded)}
          className={dt.searchBar}
        >
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
            <svg
              className="h-4 w-4 text-brand-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <span className="text-sm font-bold tracking-tight uppercase">
              Search Pack Sizes
            </span>
          </div>
          {isSearchExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDownIcon />}
        </div>

        {/* Search Form */}
        {isSearchExpanded && (
          <div className={dt.searchForm}>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className={form.field}>
                <label className={form.label}>รหัสสินค้า / ชื่อสินค้า</label>
                <input
                  className={form.input}
                  value={searchProductCode}
                  onChange={(e) => setSearchProductCode(e.target.value)}
                  placeholder="ระบุรหัสหรือชื่อสินค้า"
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
              </div>
              <div className={form.field}>
                <label className={form.label}>รหัส Pack / คำอธิบาย</label>
                <input
                  className={form.input}
                  value={searchPackSizeCode}
                  onChange={(e) => setSearchPackSizeCode(e.target.value)}
                  placeholder="ระบุรหัสหรือคำอธิบาย Pack Size"
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-2">
              <button
                type="button"
                onClick={handleClearSearch}
                className={`${btn.base} ${btn.md} ${btn.secondary}`}
              >
                <RotateCcw className="h-4 w-4" />
                <span>ล้างค่า</span>
              </button>
              <button
                type="button"
                onClick={handleSearch}
                className={`${btn.base} ${btn.md} ${btn.primary}`}
              >
                <Search className="h-4 w-4" />
                <span>ค้นหา</span>
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className={dt.scrollArea}>
          <table className={dt.table}>
            <thead className={dt.thead}>
              <tr>
                <th className={`${dt.thCenter} w-16`}>#</th>
                <th className={dt.th}>รหัสสินค้า / ชื่อสินค้า</th>
                <th className={dt.th}>รหัส Pack</th>
                <th className={dt.th}>คำอธิบาย</th>
                <th className={`${dt.thCenter} w-36`}>จำนวน (ชิ้น/แพ็ค)</th>
                <th className={`${dt.thCenter} w-24`}>จัดการ</th>
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {loading ? (
                <tr>
                  <td colSpan={6} className={dt.empty}>
                    Loading...
                  </td>
                </tr>
              ) : paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={6} className={dt.empty}>
                    ไม่พบข้อมูล Pack Size
                  </td>
                </tr>
              ) : (
                paginatedList.map((item, index) => (
                  <tr key={item.id} className={dt.tr}>
                    <td className={dt.tdCenter}>
                      <span className="font-bold text-gray-400">
                        #{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                      </span>
                    </td>
                    <td className={dt.td}>
                      <div className="font-bold text-blue-700 dark:text-blue-400">
                        {item.productCode}
                      </div>
                      {item.productName && item.productName !== item.productCode && (
                        <div className="text-[11px] italic text-gray-500 dark:text-gray-400">
                          {item.productName}
                        </div>
                      )}
                      {item.productShortName && (
                        <div className="text-[10px] text-gray-400 dark:text-gray-500">
                          ({item.productShortName})
                        </div>
                      )}
                    </td>
                    <td className={dt.td}>{item.packSizeCode ?? "-"}</td>
                    <td className={dt.td}>{item.packSizeDesc ?? "-"}</td>
                    <td className={dt.tdCenter}>{item.amount ?? "-"}</td>
                    <td className={dt.td}>
                      <div className="flex justify-center space-x-2">
                        <button
                          onClick={() => handleEditClick(item)}
                          className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-700 dark:bg-blue-900/30"
                          title="แก้ไขข้อมูล Pack Size"
                        >
                          <PencilIcon />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(item)}
                          className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90 dark:border-red-700 dark:bg-red-900/30"
                          title="ลบ Pack Size"
                        >
                          <TrashBinIcon />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredList.length > 0 && (
          <div className={dt.footer}>
            <div className={dt.footerText}>
              Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
              {Math.min(currentPage * ITEMS_PER_PAGE, filteredList.length)}{" "}
              of {filteredList.length} entries
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className={dt.navBtn}
              >
                <ChevronLeftIcon />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={currentPage === page ? dt.pageBtnActive : dt.pageBtn}
                >
                  {page}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className={`${dt.navBtn} rotate-180`}
              >
                <ChevronLeftIcon />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Create Modal ── */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        showCloseButton={false}
        className="max-w-lg"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Package className="h-5 w-5" />
            <h3 className="text-lg font-black tracking-tight uppercase">
              เพิ่ม Pack Size ใหม่ (Add Pack Size)
            </h3>
          </div>
          <button
            onClick={() => setShowCreateModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/20"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-8">
          {/* Product Code — Searchable Dropdown (Popover + Command) */}
          <div className={form.field}>
            <label className={form.label}>รหัสสินค้า (Product Code)*</label>
            <Popover open={productPopoverOpen} onOpenChange={setProductPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={productPopoverOpen}
                  className="w-full justify-between font-normal text-slate-800 dark:text-slate-200"
                >
                  {newPackSize.productCode || "-- ค้นหาและเลือกรหัสสินค้า --"}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[420px] p-0">
                <Command filter={(value, search) =>
                  value.toLowerCase().includes(search.toLowerCase()) ? 1 : 0
                }>
                  <CommandInput placeholder="พิมพ์เพื่อค้นหารหัสหรือชื่อสินค้า..." />
                  <CommandList>
                    <CommandEmpty>ไม่พบข้อมูลสินค้า</CommandEmpty>
                    <CommandGroup>
                      {products.map((p) => (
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
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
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
            <label className={form.label}>รหัส Pack Size</label>
            <input
              type="text"
              value={newPackSize.packSizeCode}
              onChange={(e) => setNewPackSize({ ...newPackSize, packSizeCode: e.target.value })}
              placeholder="ตัวอย่าง: 12-PKG"
              className={form.input}
            />
          </div>

          <div className={form.field}>
            <label className={form.label}>คำอธิบาย Pack Size</label>
            <input
              type="text"
              value={newPackSize.packSizeDesc}
              onChange={(e) => setNewPackSize({ ...newPackSize, packSizeDesc: e.target.value })}
              placeholder="ตัวอย่าง: กล่อง 500ml 12ชิ้น/แพ็ค"
              className={form.input}
            />
          </div>

          <div className={form.field}>
            <label className={form.label}>จำนวนชิ้น/แพ็ค (Amount)</label>
            <input
              type="number"
              min={1}
              value={newPackSize.amount ?? ""}
              onChange={(e) =>
                setNewPackSize({
                  ...newPackSize,
                  amount: e.target.value ? parseInt(e.target.value) : null,
                })
              }
              placeholder="ตัวอย่าง: 12"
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
            className="flex-1 py-3.5 text-xs font-black tracking-widest text-slate-400 uppercase transition-all hover:text-slate-600"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleCreate}
            disabled={createLoading || !newPackSize.productCode}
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
        className="max-w-lg"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
          <div className="flex items-center space-x-3">
            <Package className="h-5 w-5" />
            <h3 className="text-lg font-black tracking-tight uppercase">
              แก้ไขข้อมูล Pack Size (Edit Pack Size)
            </h3>
          </div>
          <button
            onClick={() => setShowEditModal(false)}
            className="rounded-full p-2 transition-colors hover:bg-white/20"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-8">
          {/* ProductCode — read-only */}
          <div className={form.field}>
            <label className={form.label}>รหัสสินค้า (Product Code)</label>
            <input
              type="text"
              value={editTarget?.productCode ?? ""}
              disabled
              className={`${form.input} cursor-not-allowed opacity-60`}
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
            <label className={form.label}>รหัส Pack Size</label>
            <input
              type="text"
              value={editForm.packSizeCode ?? ""}
              onChange={(e) => setEditForm({ ...editForm, packSizeCode: e.target.value })}
              placeholder="ตัวอย่าง: 12-PKG"
              className={form.input}
              autoFocus
            />
          </div>

          <div className={form.field}>
            <label className={form.label}>คำอธิบาย Pack Size</label>
            <input
              type="text"
              value={editForm.packSizeDesc ?? ""}
              onChange={(e) => setEditForm({ ...editForm, packSizeDesc: e.target.value })}
              placeholder="ตัวอย่าง: กล่อง 500ml 12ชิ้น/แพ็ค"
              className={form.input}
            />
          </div>

          <div className={form.field}>
            <label className={form.label}>จำนวนชิ้น/แพ็ค (Amount)</label>
            <input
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
            className="flex-1 py-3.5 text-xs font-black tracking-widest text-slate-400 uppercase transition-all hover:text-slate-600"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleEditSave}
            disabled={editLoading}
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
              {deleteError}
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

      {/* ── Toast Notifications ── */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
