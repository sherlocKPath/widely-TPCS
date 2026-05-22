"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Edit2,
  Plus,
  Trash2,
  Settings,
  Layers,
  Save,
  Edit3,
  Package,
  X,
  ChevronsUpDown,
  Calendar,
  Info,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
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
import { materialService } from "@/services/materialService";
import { masterService } from "@/services/masterService";
import PageLoader from "@/components/ui/PageLoader";
import InlineLoader from "@/components/ui/InlineLoader";
import MobileSearchSelect from "@/components/ui/MobileSearchSelect";
import { dt } from "@/styles/dataTable";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import DatePickerModal from "@/components/ui/datepicker/DatePickerModal";
import type {
  MaterialRequisitionDetailDto,
  MaterialRequisitionItemDto,
} from "@/types/production";
import type {
  ProductLookupDto,
  InventoryLocationLookupDto,
  InventoryLotLookupDto,
} from "@/types/master";
import { usePermission } from "@/hooks/usePermission";
import { blockNegativeKeys, validateNonNegativeNumber } from "@/lib/validationForm";

interface MaterialDetailContentProps {
  id: string;
}

interface LocalItemFormData {
  materialCode: string;
  locationCode: string;
  lotNo: string;
  productionDate: string;
  requisitionDate: string;
  amount: string | number;
  remark: string;
}

const emptyForm: LocalItemFormData = {
  materialCode: "",
  locationCode: "",
  lotNo: "",
  productionDate: "",
  requisitionDate: "",
  amount: "",
  remark: "",
};

/** แสดงวันที่จาก UTC timestamp เป็นวันที่ตามเวลาไทย (dd/MM/yyyy) ไม่ขึ้นกับ timezone ของ browser — สำคัญกับงานกะดึก */
function formatBkkDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Bangkok" });
}

export default function MaterialDetailContent({
  id,
}: MaterialDetailContentProps) {
  const router = useRouter();
  const { canCreate, canEdit, canDelete } = usePermission("/production/materials");
  const [detail, setDetail] = useState<MaterialRequisitionDetailDto | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- Local items state ---
  const [localItems, setLocalItems] = useState<MaterialRequisitionItemDto[]>(
    [],
  );

  // --- Material combobox state ---
  const [materialPopoverOpen, setMaterialPopoverOpen] = useState(false);
  const [materialSearch, setMaterialSearch] = useState("");
  const [productOptions, setProductOptions] = useState<ProductLookupDto[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);

  // --- Location combobox state ---
  const [locationPopoverOpen, setLocationPopoverOpen] = useState(false);
  const [locationOptions, setLocationOptions] = useState<InventoryLocationLookupDto[]>([]);
  const [isLoadingLocations, setIsLoadingLocations] = useState(false);

  // --- Lot No combobox state ---
  const [lotPopoverOpen, setLotPopoverOpen] = useState(false);
  const [lotOptions, setLotOptions] = useState<InventoryLotLookupDto[]>([]);
  const [isLoadingLots, setIsLoadingLots] = useState(false);

  // --- Modal state ---
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [deletingIndex, setDeletingIndex] = useState<number | null>(null);
  const [formData, setFormData] = useState<LocalItemFormData>(emptyForm);
  const [formErrors, setFormErrors] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await materialService.getDetail(id);
      if (res.data.success && res.data.data) {
        setDetail(res.data.data);
        setLocalItems(res.data.data.items ?? []);
      } else {
        setError("ไม่พบข้อมูล Job Order");
      }
    } catch {
      setError("เกิดข้อผิดพลาดในการโหลดข้อมูล");
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  // --- Debounced product search for combobox ---
  useEffect(() => {
    if (!showFormModal) return;

    let isMounted = true;
    const delayDebounceFn = setTimeout(() => {
      if (isMounted) setIsLoadingProducts(true);
      masterService
        .getProductLookup(materialSearch || undefined)
        .then((res) => {
          if (isMounted && res.data.success && res.data.data) {
            setProductOptions(res.data.data);
          }
        })
        .catch(() => { })
        .finally(() => {
          if (isMounted) setIsLoadingProducts(false);
        });
    }, 500);

    return () => {
      isMounted = false;
      clearTimeout(delayDebounceFn);
    };
  }, [showFormModal, materialSearch]);

  // --- Fetch location options from VwInventoryLot by materialCode ---
  useEffect(() => {
    if (!showFormModal) return;
    if (!formData.materialCode) {
      setLocationOptions([]);
      return;
    }

    let isMounted = true;
    setIsLoadingLocations(true);
    masterService
      .getInventoryLocationLookup(formData.materialCode)
      .then((res) => {
        if (isMounted && res.data.success && res.data.data) {
          setLocationOptions(res.data.data.filter((loc) => loc.totalStockQty > 0));
        }
      })
      .catch(() => { })
      .finally(() => {
        if (isMounted) setIsLoadingLocations(false);
      });

    return () => {
      isMounted = false;
    };
  }, [showFormModal, formData.materialCode]);

  // --- Fetch lot options when materialCode + locationCode are set ---
  useEffect(() => {
    if (!showFormModal) return;
    if (!formData.materialCode || !formData.locationCode) {
      setLotOptions([]);
      return;
    }

    let isMounted = true;
    setIsLoadingLots(true);
    masterService
      .getInventoryLotLookup(formData.materialCode, formData.locationCode)
      .then((res) => {
        if (isMounted && res.data.success && res.data.data) {
          setLotOptions(res.data.data.filter((lot) => (lot.currentStockQty ?? 0) > 0));
        }
      })
      .catch(() => { })
      .finally(() => {
        if (isMounted) setIsLoadingLots(false);
      });

    return () => {
      isMounted = false;
    };
  }, [showFormModal, formData.materialCode, formData.locationCode]);

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/production/materials");
    }
  };

  const handleAddClick = () => {
    setEditingIndex(null);
    setFormData({
      ...emptyForm,
      materialCode: detail?.materialCode ?? "",
      requisitionDate: format(new Date(), "yyyy-MM-dd"),
    });
    setFormErrors(null);
    setMaterialSearch("");
    setShowFormModal(true);
  };

  const handleEditClick = (index: number) => {
    const item = localItems[index];
    setEditingIndex(index);
    setFormData({
      materialCode: item.materialCode ?? "",
      locationCode: item.locationCode ?? "",
      lotNo: item.lotNo ?? "",
      productionDate: item.productionDate ? item.productionDate.slice(0, 10) : "",
      requisitionDate: item.requisitionDate ? item.requisitionDate.slice(0, 10) : "",
      amount: item.amount ?? "",
      remark: item.remark ?? "",
    });
    setFormErrors(null);
    setMaterialSearch("");
    setShowFormModal(true);
  };

  const handleFormSave = async () => {
    if (!detail) return;

    const matCode = String(formData.materialCode).trim();
    const lotNo = String(formData.lotNo).trim();
    const prodDate = String(formData.productionDate).trim();
    const reqDate = String(formData.requisitionDate).trim();
    const amtStr = String(formData.amount).trim();

    const missing: string[] = [];
    if (!matCode) missing.push("รหัสวัตถุดิบ");
    if (!lotNo) missing.push("Lot No.");
    if (!prodDate) missing.push("วันที่ผลิตวัตถุดิบ");
    if (!reqDate) missing.push("วันที่เบิก");
    if (!amtStr) missing.push("จำนวน");

    if (missing.length > 0) {
      setFormErrors(`กรุณากรอก ${missing.join(", ")} ให้ครบถ้วน`);
      return;
    }

    // ── ตรวจสอบค่าติดลบ (safety-net สำหรับ Mobile) ──
    const negErr = validateNonNegativeNumber(amtStr, "จำนวน (ม้วน)");
    if (negErr) {
      setFormErrors(negErr);
      return;
    }

    const amount = Number(amtStr);
    if (isNaN(amount) || amount <= 0) {
      setFormErrors("จำนวนต้องมากกว่า 0");
      return;
    }

    const selectedLot = lotOptions.find((l) => l.lotNo === lotNo);
    if (selectedLot && selectedLot.currentStockQty != null && amount > selectedLot.currentStockQty) {
      setFormErrors(`จำนวนต้องไม่เกินจำนวนคงเหลือใน Lot (${selectedLot.currentStockQty.toLocaleString()} ม้วน)`);
      return;
    }

    try {
      setIsSubmitting(true);
      const itemData = {
        materialCode: formData.materialCode || undefined,
        locationCode: formData.locationCode || undefined,
        lotNo: formData.lotNo || undefined,
        productionDate: formData.productionDate || undefined,
        requisitionDate: formData.requisitionDate || undefined,
        amount,
        remark: formData.remark || undefined,
      };

      if (editingIndex !== null) {
        // แก้ไข item → เรียก API ทันที
        const itemId = localItems[editingIndex].id;
        await materialService.updateItem(id, itemId, itemData);
        toast.success("อัปเดตรายการเบิกวัตถุดิบสำเร็จ");
      } else {
        // เพิ่ม item ใหม่ → เรียก API ทันที (backend จะเปลี่ยนสถานะเป็น MAT_ISSUED)
        await materialService.addItem(id, itemData);
        toast.success("เพิ่มรายการเบิกวัตถุดิบสำเร็จ");
      }

      setShowFormModal(false);
      setEditingIndex(null);
      setFormData(emptyForm);
      setFormErrors(null);

      // reload ข้อมูลจาก API
      await loadDetail();
    } catch {
      toast.error("เกิดข้อผิดพลาดในการบันทึกข้อมูล");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClick = (index: number) => {
    setDeletingIndex(index);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (deletingIndex !== null) {
      try {
        setIsSubmitting(true);
        const itemId = localItems[deletingIndex].id;
        await materialService.deleteItem(id, itemId);
        toast.success("ลบรายการเบิกวัตถุดิบสำเร็จ");

        // reload ข้อมูลจาก API
        await loadDetail();
      } catch {
        toast.error("เกิดข้อผิดพลาดในการลบข้อมูล");
      } finally {
        setIsSubmitting(false);
      }
    }
    setShowDeleteConfirm(false);
    setDeletingIndex(null);
  };

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors) setFormErrors(null);
  };

  if (isLoading) {
    return <PageLoader />;
  }

  if (error) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4">
        <p className="text-sm text-red-500">{error}</p>
        <button
          onClick={handleBack}
          className={`${btn.base} ${btn.md} ${btn.secondary}`}
        >
          กลับไปหน้ารายการ
        </button>
      </div>
    );
  }

  const isReadOnly = detail?.statusCode === "COMPLETED";

  return (
    <div className="pb-20 font-sans text-slate-800 dark:text-gray-200">
      <main className="mx-auto max-w-7xl px-4 pt-4 md:px-6 lg:px-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* --- 1. PAGE TITLE + BACK --- */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-blue-600 dark:text-blue-400">
              <Package size={24} />
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-800 dark:text-white">
                ใบเบิกวัตถุดิบ Job No :{" "}
                <span className="text-brand-600 dark:text-brand-400">
                  {detail?.jobNo ?? ""}
                </span>
              </h1>
            </div>
          </div>
          <button
            onClick={handleBack}
            className={`${btn.base} ${btn.md} ${btn.secondary} uppercase`}
          >
            <ChevronLeft size={16} /> <span>กลับ</span>
          </button>
        </div>

        {isReadOnly && (
          <div className="mb-4 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-400">
            <Info size={18} className="shrink-0" />
            <span>
              Job นี้ปิดงานแล้ว (ผลิตเสร็จ) — โหมดอ่านอย่างเดียว
              หากต้องการแก้ไข กรุณาเปลี่ยน <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs dark:bg-amber-900/40">finish_flag</code> ใน ERP เป็น 0 ก่อน
            </span>
          </div>
        )}

        {/* --- 2. INFORMATION CARDS --- */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <InfoCard
            title="Job Information"
            icon={<Settings size={18} className="text-blue-600" />}
            className="sm:col-span-2 lg:col-span-1"
          >
            <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-1">
              <div className="space-y-1">
                <DetailRow
                  label="Job No."
                  value={detail?.jobNo}
                  color="text-blue-600"
                  isStrong
                />
                <DetailRow
                  label="วันที่สั่งผลิต"
                  value={
                    detail?.orderDate
                      ? format(new Date(detail.orderDate), "dd/MM/yyyy")
                      : "-"
                  }
                  isStrong
                />
                <DetailRow
                  label="จำนวนสั่งผลิต"
                  value={
                    detail?.orderQty != null
                      ? detail.orderQty.toLocaleString()
                      : "-"
                  }
                  isStrong
                />
              </div>
              <div className="mt-1 space-y-1 sm:mt-0 lg:mt-1">
                <DetailRow
                  label="รหัสสินค้า"
                  value={detail?.productCode ?? "-"}
                  isStrong
                />
                <DetailRow
                  label="รหัสย่อ"
                  value={detail?.shortCode ?? "-"}
                  isStrong
                />
              </div>
            </div>
          </InfoCard>

          <InfoCard
            title="Mol Information"
            icon={<Layers size={18} className="text-indigo-600" />}
          >
            <DetailRow
              label="รหัสโมล"
              value={detail?.molCode ?? "-"}
              isStrong
            />
            <DetailRow
              label="โมลยาว"
              value={
                detail?.molLenght != null
                  ? detail.molLenght.toLocaleString()
                  : "-"
              }
              isStrong
            />
            <DetailRow
              label="จน. ชิ้น/โมล"
              value={
                detail?.molPiece != null
                  ? detail.molPiece.toLocaleString()
                  : "-"
              }
              isStrong
            />
          </InfoCard>

          <InfoCard
            title="Material Information"
            icon={<Package size={18} className="text-emerald-600" />}
          >
            <DetailRow
              label="รหัสวัตถุดิบ"
              value={detail?.materialCode ?? "-"}
              isStrong
            />
            <DetailRow
              label="ม้วนยาว"
              value={
                detail?.matRollLenght != null
                  ? detail.matRollLenght.toLocaleString()
                  : "-"
              }
              isStrong
            />
            <DetailRow
              label="จำนวนม้วน"
              value={
                detail?.matRollQty != null
                  ? detail.matRollQty.toLocaleString()
                  : "-"
              }
              isStrong
            />
          </InfoCard>
        </div>

        {/* --- 3. REQUISITION ITEMS TABLE --- */}
        <div className={dt.wrapper}>
          <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50/50 px-6 py-4 dark:border-gray-700 dark:bg-white/[0.02]">
            <h3 className="flex items-center gap-2 text-sm font-bold text-gray-700 uppercase dark:text-gray-200">
              <Layers size={18} /> รายการเบิกวัตถุดิบ
            </h3>
            {canCreate && !isReadOnly && (
              <button
                onClick={handleAddClick}
                className={`${btn.base} ${btn.sm} ${btn.primary} uppercase`}
              >
                <Plus size={14} /> <span>เพิ่มรายการเบิก</span>
              </button>
            )}
          </div>
          <div className={dt.scrollArea}>
            <table className={dt.table}>
              <thead className={dt.thead}>
                <tr>
                  <th className={`${dt.thCenter} w-28`}>Tool</th>
                  <th className={`${dt.thCenter} w-28`}>ลำดับ</th>
                  <th className={dt.th}>รหัสวัตถุดิบ</th>
                  <th className={dt.th}>Lot No.</th>
                  <th className={dt.thCenter}>วันที่ผลิตวัตถุดิบ</th>
                  <th className={dt.thCenter}>วันที่เบิก</th>
                  <th className={dt.thCenter}>จำนวน (ม้วน)</th>
                  <th className={dt.th}>หมายเหตุ</th>
                </tr>
              </thead>
              <tbody className={dt.tbody}>
                {localItems.length === 0 && (
                  <tr>
                    <td colSpan={8} className={dt.empty}>
                      ยังไม่มีรายการเบิกวัตถุดิบ กดปุ่ม
                      &quot;เพิ่มรายการเบิก&quot; เพื่อเริ่มสร้าง
                    </td>
                  </tr>
                )}
                {localItems.map((item, index) => (
                  <tr key={item.id} className={dt.tr}>
                    <td className={dt.td}>
                      {/* --- CUSTOM TOOL BUTTONS (Not using btn.icon) --- */}
                      <div className="flex items-center justify-center space-x-2">
                        {canEdit && !isReadOnly && (
                          <button
                            onClick={() => handleEditClick(index)}
                            className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-600 shadow-sm transition-all hover:bg-blue-600 hover:text-white dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                            title="Edit"
                          >
                            <Edit2 size={14} />
                          </button>
                        )}
                        {canDelete && !isReadOnly && (
                          <button
                            onClick={() => handleDeleteClick(index)}
                            className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-600 shadow-sm transition-all hover:bg-red-600 hover:text-white dark:border-red-800 dark:bg-red-900/30 dark:text-red-400"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                        {isReadOnly && (
                          <span className="text-xs italic text-gray-400 dark:text-gray-500">—</span>
                        )}
                      </div>
                    </td>
                    <td className={`${dt.tdCenter} font-bold text-gray-400`}>
                      {item.seq}
                    </td>
                    <td
                      className={`${dt.td} font-bold text-gray-800 dark:text-gray-200`}
                    >
                      {item.materialCode ?? "-"}
                    </td>
                    <td className={dt.td}>{item.lotNo ?? "-"}</td>
                    <td className={dt.tdCenter}>
                      {item.productionDate
                        ? format(new Date(item.productionDate), "dd/MM/yyyy")
                        : "-"}
                    </td>
                    <td className={dt.tdCenter}>
                      {item.requisitionDate ? formatBkkDate(item.requisitionDate) : "-"}
                    </td>
                    <td
                      className={`${dt.tdCenter} font-bold text-orange-600 dark:text-orange-400`}
                    >
                      {item.amount ?? 0}
                    </td>
                    <td className={`${dt.td} text-xs italic text-gray-400`}>
                      {item.remark ?? "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* --- ADD / EDIT MODAL --- */}
      {showFormModal && (
        <Modal
          isOpen={showFormModal}
          onClose={() => setShowFormModal(false)}
          showCloseButton={false}
          className="max-w-[56rem]"
          disableClickOutside={true}
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
            <h3 className="flex items-center text-lg font-black tracking-tight uppercase">
              {editingIndex !== null ? (
                <>
                  <Edit2 size={18} className="mr-2" /> แก้ไขรายการเบิกวัตถุดิบ
                </>
              ) : (
                <>
                  <Plus size={18} className="mr-2" /> เพิ่มรายการเบิกวัตถุดิบ
                </>
              )}
            </h3>
            <button
              onClick={() => setShowFormModal(false)}
              className="rounded-full p-2 transition-colors hover:bg-white/20"
            >
              <X size={20} />
            </button>
          </div>

          {/* Modal Body */}
          <div className="space-y-6 p-8">
            {formErrors && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                {formErrors}
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {/* Material Code — Combobox Search (responsive: popover on desktop, full-screen on tablet/mobile) */}
              <div className={form.field}>
                <label className={form.label}>รหัสวัตถุดิบ *</label>
                <MobileSearchSelect
                  open={materialPopoverOpen}
                  onOpenChange={setMaterialPopoverOpen}
                  value={formData.materialCode}
                  placeholder="เลือกรหัสวัตถุดิบ..."
                  searchPlaceholder="ค้นหารหัสหรือชื่อวัตถุดิบ..."
                  searchValue={materialSearch}
                  onSearchChange={setMaterialSearch}
                  isLoading={isLoadingProducts}
                >
                  {productOptions.map((p) => (
                    <CommandItem
                      key={p.productCode}
                      value={`${p.productCode} ${p.productName}`}
                      onSelect={() => {
                        setFormData((prev) => ({
                          ...prev,
                          materialCode: p.productCode,
                          locationCode: "",
                          lotNo: "",
                        }));
                        if (formErrors) setFormErrors(null);
                        setMaterialPopoverOpen(false);
                      }}
                    >
                      <span className="font-semibold">{p.productCode}</span>
                      <span className="ml-2 text-xs text-slate-400">
                        {p.productName}
                      </span>
                    </CommandItem>
                  ))}
                </MobileSearchSelect>
              </div>

              {/* Location — Combobox (depends on materialCode) */}
              <div className={form.field}>
                <label className={form.label}>Location *</label>
                {formData.materialCode ? (
                  <Popover open={locationPopoverOpen} onOpenChange={setLocationPopoverOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={locationPopoverOpen}
                        className="w-full justify-between font-normal text-slate-800 dark:text-gray-200"
                      >
                        {formData.locationCode
                          ? formData.locationCode
                          : "เลือก Location..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverPortal>
                      <PopoverContent className="w-80 p-0" side="bottom" align="start">
                        <Command>
                          <CommandInput placeholder="ค้นหา Location..." />
                          <CommandList>
                            {isLoadingLocations && (
                              <InlineLoader />
                            )}
                            <CommandEmpty>ไม่พบข้อมูล</CommandEmpty>
                            <CommandGroup>
                              {locationOptions.map((loc) => (
                                <CommandItem
                                  key={loc.locationCode}
                                  value={`${loc.locationCode} ${loc.locationName ?? ""}`}
                                  onSelect={() => {
                                    setFormData((prev) => ({
                                      ...prev,
                                      locationCode: loc.locationCode,
                                      lotNo: "",
                                    }));
                                    if (formErrors) setFormErrors(null);
                                    setLocationPopoverOpen(false);
                                  }}
                                >
                                  <span className="font-semibold">{loc.locationCode}</span>
                                  <span className="ml-2 text-xs text-slate-400">
                                    {loc.locationName}
                                  </span>
                                  <span className="ml-auto text-xs text-emerald-600 dark:text-emerald-400">
                                    คงเหลือ {loc.totalStockQty?.toLocaleString() ?? 0}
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
                  <Button
                    variant="outline"
                    disabled
                    className="w-full justify-between font-normal text-slate-400"
                  >
                    กรุณาเลือกรหัสวัตถุดิบก่อน
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                )}
              </div>

              {/* Lot No — Combobox (depends on materialCode + locationCode) */}
              <div className={form.field}>
                <label className={form.label}>Lot No. *</label>
                {formData.materialCode && formData.locationCode ? (
                  <Popover open={lotPopoverOpen} onOpenChange={setLotPopoverOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={lotPopoverOpen}
                        className="w-full justify-between font-normal text-slate-800 dark:text-gray-200"
                      >
                        {formData.lotNo
                          ? formData.lotNo
                          : "เลือก Lot No..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverPortal>
                      <PopoverContent className="w-80 p-0" side="bottom" align="start">
                        <Command>
                          <CommandInput placeholder="ค้นหา Lot No..." />
                          <CommandList>
                            {isLoadingLots && (
                              <InlineLoader />
                            )}
                            <CommandEmpty>ไม่พบข้อมูล</CommandEmpty>
                            <CommandGroup>
                              {lotOptions.map((lot) => (
                                <CommandItem
                                  key={`${lot.lotNo}-${lot.seqNo ?? ""}`}
                                  value={`${lot.lotNo} ${lot.seqNo ?? ""}`}
                                  onSelect={() => {
                                    setFormData((prev) => ({
                                      ...prev,
                                      lotNo: lot.lotNo,
                                    }));
                                    if (formErrors) setFormErrors(null);
                                    setLotPopoverOpen(false);
                                  }}
                                >
                                  <span className="font-semibold">{lot.lotNo}</span>
                                  <span className="ml-2 text-xs text-slate-400">
                                    คงเหลือ {lot.currentStockQty?.toLocaleString() ?? 0}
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
                  <Button
                    variant="outline"
                    disabled
                    className="w-full justify-between font-normal text-slate-400"
                  >
                    กรุณาเลือกรหัสวัตถุดิบและ Location ก่อน
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {/* Production Date — exact styling like CuttingContent */}
              <div className={form.field}>
                <label className={form.label}>วันที่ผลิตวัตถุดิบ *</label>
                <DatePickerModal
                  value={formData.productionDate}
                  onSelect={(v) =>
                    setFormData((prev) => ({ ...prev, productionDate: v }))
                  }
                  placeholder="ระบุวันที่ผลิตวัตถุดิบ"
                />
              </div>

              {/* Withdrawal Date (วันที่เบิก) — แก้ไขได้, default = วันนี้ */}
              <div className={form.field}>
                <label className={form.label}>วันที่เบิก *</label>
                <DatePickerModal
                  value={formData.requisitionDate}
                  onSelect={(v) =>
                    setFormData((prev) => ({ ...prev, requisitionDate: v }))
                  }
                  placeholder="ระบุวันที่เบิก"
                />
              </div>

              {/* Amount */}
              <div className={form.field}>
                <label className={form.label}>จำนวน (ม้วน) *</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="amount"
                  placeholder="0.00"
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  value={formData.amount}
                  onChange={handleInputChange}
                  onKeyDown={blockNegativeKeys}
                />
                {(() => {
                  const selectedLot = formData.lotNo
                    ? lotOptions.find((l) => l.lotNo === formData.lotNo)
                    : null;
                  return selectedLot && selectedLot.currentStockQty != null ? (
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-blue-500 dark:text-blue-400">
                      <Info size={12} />
                      จำนวนสูงสุด{" "}
                      <span className="font-semibold">
                        {selectedLot.currentStockQty.toLocaleString()}
                      </span>{" "}
                      ม้วน
                    </p>
                  ) : null;
                })()}
              </div>
            </div>

            {/* Remark */}
            <div className={form.field}>
              <label className={form.label}>หมายเหตุ</label>
              <textarea
                name="remark"
                rows={3}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                placeholder="ระบุข้อมูลเพิ่มเติม (ถ้ามี)"
                value={formData.remark}
                onChange={handleInputChange}
              ></textarea>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex justify-end space-x-3 border-t border-slate-200 bg-slate-50 p-6 dark:border-gray-700 dark:bg-gray-800">
            <button
              onClick={() => setShowFormModal(false)}
              className={`${btn.base} ${btn.md} ${btn.secondary} uppercase`}
            >
              ยกเลิก
            </button>
            <button
              onClick={handleFormSave}
              disabled={isSubmitting}
              className={`${btn.base} ${btn.md} ${btn.primary} px-8 uppercase`}
            >
              <Save size={16} />
              <span>
                {isSubmitting
                  ? "กำลังบันทึก..."
                  : editingIndex !== null
                    ? "บันทึกการแก้ไข"
                    : "เพิ่มรายการ"}
              </span>
            </button>
          </div>
        </Modal>
      )}

      {/* --- DELETE CONFIRM MODAL --- */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        showCloseButton={false}
        className="max-w-sm"
        disableClickOutside={true}
      >
        <div className="p-6 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-900/20 dark:text-red-400">
            <Trash2 size={32} />
          </div>
          <h3 className="mb-2 text-lg font-bold text-slate-800 dark:text-white">
            ยืนยันการลบรายการ?
          </h3>
          <p className="mb-2 text-sm text-slate-500 dark:text-gray-400">
            {deletingIndex !== null && localItems[deletingIndex]
              ? `ลำดับที่ ${localItems[deletingIndex].seq} — ${localItems[deletingIndex].materialCode}`
              : "รายการนี้"}
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                setShowDeleteConfirm(false);
                setDeletingIndex(null);
              }}
              className={`${btn.base} ${btn.md} ${btn.secondary} w-full`}
            >
              ยกเลิก
            </button>
            <button
              onClick={handleDeleteConfirm}
              className={`${btn.base} ${btn.md} ${btn.danger} w-full`}
            >
              ยืนยัน
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// --- Sub-components (Info Cards) ---

interface InfoCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onEdit?: () => void;
  className?: string;
}

const InfoCard: React.FC<InfoCardProps> = ({
  title,
  icon,
  children,
  onEdit,
  className = "",
}) => (
  <div className={`relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-gray-700 dark:bg-gray-800 ${className}`}>
    <div>
      <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          {icon}
          <h4 className="text-xs font-bold tracking-widest text-slate-500 uppercase dark:text-gray-400">
            {title}
          </h4>
        </div>

        {onEdit && (
          <button
            onClick={onEdit}
            title="แก้ไขข้อมูล"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-all hover:bg-blue-50 hover:text-blue-600 active:scale-90"
          >
            <Edit3 size={14} />
          </button>
        )}
      </div>
      <div className="space-y-1">{children}</div>
    </div>
  </div>
);

interface DetailRowProps {
  label: string;
  value?: string | number;
  isStrong?: boolean;
  color?: string;
}

const DetailRow: React.FC<DetailRowProps> = ({
  label,
  value,
  isStrong,
  color = "text-slate-700 dark:text-gray-200",
}) => (
  <div className="group flex items-start justify-between gap-4 border-b border-dashed border-slate-100 py-1.5 last:border-0 dark:border-gray-700/50">
    <span className="whitespace-nowrap pt-0.5 text-[11px] font-medium tracking-tight text-slate-500 sm:text-xs dark:text-gray-400">
      {label}
    </span>
    <span
      className={`break-words text-right text-sm ${isStrong ? "font-bold" : "font-medium"} ${color}`}
    >
      {value || "-"}
    </span>
  </div>
);