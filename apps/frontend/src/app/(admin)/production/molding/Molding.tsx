"use client";
import React, { useState, useMemo } from "react";
import {
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Edit,
  Trash2,
  Clock,
  RotateCcw,
} from "lucide-react";

// --- Interfaces ---
interface MoldingRecord {
  id: string;
  jobNo: string;
  productCode: string;
  machineCode: string;
  materialId: string;
  mfgDate: string;
  startTime: string;
  endTime: string;
  shift: string;
  createdBy: string;
  updatedBy: string;
}

interface SearchState {
  jobNo: string;
  productCode: string;
  machineCode: string;
  materialId: string;
  startDate: string;
  endDate: string;
  shift: string;
  user: string;
}

interface ProductMoldingProps {
  onAddNew: () => void;
  onEdit: (record: MoldingRecord) => void;
}

const ProductMolding: React.FC<ProductMoldingProps> = ({
  onAddNew,
  onEdit,
}) => {
  // Mock Data
  const [moldingRecords] = useState<MoldingRecord[]>([
    {
      id: "REC-001",
      jobNo: "J104/0868",
      productCode: "PP-PL17 FB",
      machineCode: "MC-VF-1",
      materialId: "5B660055FB",
      mfgDate: "2025-08-15",
      startTime: "07:00",
      endTime: "19:00",
      shift: "A",
      createdBy: "operator_01@thepvimol.com",
      updatedBy: "supervisor_01@thepvimol.com",
    },
    {
      id: "REC-002",
      jobNo: "J105/0868",
      productCode: "PP-PL18 BK",
      machineCode: "MC-VF-2",
      materialId: "5B660056BK",
      mfgDate: "2025-08-15",
      startTime: "19:00",
      endTime: "04:00",
      shift: "B",
      createdBy: "operator_02@thepvimol.com",
      updatedBy: "-",
    },
  ]);

  const [isSearchExpanded, setIsSearchExpanded] = useState(false);

  const initialSearchState: SearchState = {
    jobNo: "",
    productCode: "",
    machineCode: "",
    materialId: "",
    startDate: "",
    endDate: "",
    shift: "",
    user: "",
  };

  const [tempSearch, setTempSearch] = useState<SearchState>(initialSearchState);
  const [searchParams, setSearchParams] =
    useState<SearchState>(initialSearchState);
  const [currentPageIndex, setPageIndex] = useState(1);
  const itemsPerPage = 7;

  // Filter Logic
  const filteredRecords = useMemo(() => {
    return moldingRecords.filter((rec) => {
      const matchJob = rec.jobNo
        .toLowerCase()
        .includes(searchParams.jobNo.toLowerCase());
      const matchProduct = rec.productCode
        .toLowerCase()
        .includes(searchParams.productCode.toLowerCase());
      const matchMachine = rec.machineCode
        .toLowerCase()
        .includes(searchParams.machineCode.toLowerCase());
      const matchMaterial = rec.materialId
        .toLowerCase()
        .includes(searchParams.materialId.toLowerCase());
      const matchShift =
        searchParams.shift === "" || rec.shift === searchParams.shift;
      const matchUser =
        rec.createdBy.toLowerCase().includes(searchParams.user.toLowerCase()) ||
        rec.updatedBy.toLowerCase().includes(searchParams.user.toLowerCase());

      const recDate = new Date(rec.mfgDate);
      const start = searchParams.startDate
        ? new Date(searchParams.startDate)
        : null;
      const end = searchParams.endDate ? new Date(searchParams.endDate) : null;

      let matchDate = true;
      if (start && recDate < start) matchDate = false;
      if (end && recDate > end) matchDate = false;

      return (
        matchJob &&
        matchProduct &&
        matchMachine &&
        matchMaterial &&
        matchShift &&
        matchUser &&
        matchDate
      );
    });
  }, [moldingRecords, searchParams]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams(tempSearch);
    setPageIndex(1);
    setIsSearchExpanded(false);
  };

  const clearSearch = () => {
    setTempSearch(initialSearchState);
    setSearchParams(initialSearchState);
    setPageIndex(1);
  };

  const currentItems = filteredRecords.slice(
    (currentPageIndex - 1) * itemsPerPage,
    currentPageIndex * itemsPerPage,
  );
  const totalItems = filteredRecords.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  return (
    <div className="space-y-4">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">
          รายการบันทึกขึ้นรูปสินค้า (Molding)
        </h2>
        <button
          onClick={onAddNew}
          className="bg-brand-500 hover:bg-brand-600 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-sm transition active:scale-95"
        >
          <Plus className="h-4 w-4" />
          <span>เพิ่มบันทึกการขึ้นรูป</span>
        </button>
      </div>

      {/* Main Content Container */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        {/* Search Header */}
        <div
          onClick={() => setIsSearchExpanded(!isSearchExpanded)}
          className="flex cursor-pointer items-center justify-between border-b border-gray-200 bg-gray-50 px-5 py-3 transition hover:bg-gray-100 dark:border-gray-800 dark:bg-white/2 dark:hover:bg-white/5"
        >
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
            <Search className="text-brand-500 h-4 w-4" />
            <span className="text-sm font-bold">ค้นหา</span>
          </div>
          <ChevronDown
            className={`h-4 w-4 text-gray-500 transition-transform ${isSearchExpanded ? "rotate-180" : ""}`}
          />
        </div>

        {/* Search Form */}
        {isSearchExpanded && (
          <form
            onSubmit={handleSearchSubmit}
            className="border-b border-gray-200 px-6 py-5 dark:border-gray-800"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <SearchInput
                label="Job No."
                value={tempSearch.jobNo}
                onChange={(e) =>
                  setTempSearch({ ...tempSearch, jobNo: e.target.value })
                }
                placeholder="ระบุเลขที่ Job"
              />
              <SearchInput
                label="รหัสสินค้า"
                value={tempSearch.productCode}
                onChange={(e) =>
                  setTempSearch({ ...tempSearch, productCode: e.target.value })
                }
                placeholder="ระบุรหัสสินค้า"
              />
              <SearchInput
                label="รหัสเครื่องจักร"
                value={tempSearch.machineCode}
                onChange={(e) =>
                  setTempSearch({ ...tempSearch, machineCode: e.target.value })
                }
                placeholder="ระบุเครื่องจักร"
              />
              <SearchInput
                label="รหัสวัตถุดิบ"
                value={tempSearch.materialId}
                onChange={(e) =>
                  setTempSearch({ ...tempSearch, materialId: e.target.value })
                }
                placeholder="ระบุรหัสวัตถุดิบ"
              />

              {/* Date Range Picker */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  วันที่ผลิต (จาก - ถึง)
                </label>
                <div
                  className="flex items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <input
                    type="date"
                    value={tempSearch.startDate}
                    onChange={(e) =>
                      setTempSearch({
                        ...tempSearch,
                        startDate: e.target.value,
                      })
                    }
                    className="focus:border-brand-500 w-full rounded-md border border-gray-300 bg-white px-2 py-2 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                  />
                  <span className="text-xs text-gray-400">–</span>
                  <input
                    type="date"
                    value={tempSearch.endDate}
                    onChange={(e) =>
                      setTempSearch({ ...tempSearch, endDate: e.target.value })
                    }
                    className="focus:border-brand-500 w-full rounded-md border border-gray-300 bg-white px-2 py-2 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={clearSearch}
                className="flex items-center gap-1.5 rounded-lg bg-gray-100 px-5 py-2 text-sm font-bold text-gray-700 transition hover:bg-gray-200 active:scale-95 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                <RotateCcw className="h-4 w-4" /> ล้างค่า
              </button>
              <button
                type="submit"
                className="bg-brand-500 hover:bg-brand-600 flex items-center gap-1.5 rounded-lg px-7 py-2 text-sm font-bold text-white shadow-md transition active:scale-95"
              >
                <Search className="h-4 w-4" /> ค้นหา
              </button>
            </div>
          </form>
        )}

        {/* Table Section */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/2">
              <tr>
                <th className="w-32 px-5 py-3.5 text-center text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400">
                  Job No.
                </th>
                <th className="px-5 py-3.5 text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  รหัสสินค้า
                </th>
                <th className="px-5 py-3.5 text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  รหัสวัตถุดิบ
                </th>
                <th className="px-5 py-3.5 text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  รหัสเครื่องจักร
                </th>
                <th className="w-32 px-5 py-3.5 text-center text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  วันที่ผลิต
                </th>
                <th className="w-44 px-5 py-3.5 text-center text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  เวลาดำเนินการ
                </th>
                <th className="w-24 px-5 py-3.5 text-center text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  กะผลิต
                </th>
                <th className="px-5 py-3.5 text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  ผู้บันทึก
                </th>
                <th className="w-24 px-5 py-3.5 text-center text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400">
                  Tool
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {currentItems.length > 0 ? (
                currentItems.map((rec) => (
                  <tr
                    key={rec.id}
                    className="transition hover:bg-blue-50/30 dark:hover:bg-white/2"
                  >
                    <td className="text-brand-600 dark:text-brand-400 px-5 py-4 text-center font-bold">
                      {rec.jobNo}
                    </td>
                    <td className="px-5 py-4 font-medium text-gray-800 dark:text-white/90">
                      {rec.productCode}
                    </td>
                    <td className="px-5 py-4 text-gray-600 dark:text-gray-300">
                      {rec.materialId}
                    </td>
                    <td className="px-5 py-4 font-medium text-blue-600 dark:text-blue-400">
                      {rec.machineCode}
                    </td>
                    <td className="px-5 py-4 text-center font-bold text-gray-700 dark:text-gray-300">
                      {rec.mfgDate}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <div className="inline-flex items-center gap-1.5 rounded-md bg-gray-100 px-2 py-1 text-[11px] font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                        <Clock className="h-3 w-3 text-blue-500" />
                        <span>
                          {rec.startTime} - {rec.endTime} น.
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          rec.shift === "A"
                            ? "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400"
                            : "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400"
                        }`}
                      >
                        กะ {rec.shift}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-xs font-bold text-gray-700 dark:text-gray-300">
                        {rec.createdBy.split("@")[0]}
                      </div>
                      <div className="text-[10px] text-gray-400 italic dark:text-gray-500">
                        Upd : {rec.updatedBy.split("@")[0]}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => onEdit(rec)}
                          title="แก้ไข/ดูรายละเอียดการขึ้นรูป"
                          className="rounded-lg border border-blue-200 p-2 text-blue-500 hover:bg-blue-100 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-900/50"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          title="ลบรายการ"
                          className="rounded-lg border border-red-200 p-2 text-red-500 hover:bg-red-100 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={9}
                    className="px-6 py-12 text-center text-gray-400 italic dark:text-gray-600"
                  >
                    -- ไม่พบข้อมูลการบันทึกการผลิต --
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Section */}
        {totalItems > 0 && (
          <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-6 py-3 dark:border-gray-800 dark:bg-white/2">
            <div className="text-[11px] font-bold tracking-widest text-gray-400 uppercase dark:text-gray-600">
              Showing {(currentPageIndex - 1) * itemsPerPage + 1} -{" "}
              {Math.min(currentPageIndex * itemsPerPage, totalItems)} of{" "}
              {totalItems} entries
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPageIndex((p) => Math.max(1, p - 1))}
                disabled={currentPageIndex === 1}
                className="rounded border border-gray-300 bg-white p-1.5 text-gray-600 shadow-sm transition hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: totalPages }, (_, index) => (
                <button
                  key={index + 1}
                  onClick={() => setPageIndex(index + 1)}
                  className={`h-8 w-8 rounded text-xs font-bold transition ${
                    currentPageIndex === index + 1
                      ? "bg-brand-500 text-white shadow-md"
                      : "text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700"
                  }`}
                >
                  {index + 1}
                </button>
              ))}
              <button
                onClick={() => setPageIndex((p) => Math.min(totalPages, p + 1))}
                disabled={currentPageIndex === totalPages}
                className="rounded border border-gray-300 bg-white p-1.5 text-gray-600 shadow-sm transition hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

const SearchInput: React.FC<SearchInputProps> = ({ label, ...props }) => (
  <div className="space-y-1.5">
    <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
      {label}
    </label>
    <input
      {...props}
      type="text"
      className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 transition outline-none focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
    />
  </div>
);

export default ProductMolding;
