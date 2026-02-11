import React, { useState, useMemo } from "react";
import {
  Search,
  Plus,
  Settings,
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

const ProductMolding: React.FC<ProductMoldingProps> = ({ onAddNew, onEdit }) => {
  // Mock Data
  const [moldingRecords] = useState<MoldingRecord[]>([
    {
      id: "REC-001",
      jobNo: "J104/0868",
      productCode: "PP-PL17 FB",
      machineCode: "MC-VF-1",
      materialId: "5B660055FB",
      mfgDate: "2025-08-15", // Format YYYY-MM-DD for easier comparison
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
  const [searchParams, setSearchParams] = useState<SearchState>(initialSearchState);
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
      const start = searchParams.startDate ? new Date(searchParams.startDate) : null;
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
    currentPageIndex * itemsPerPage
  );
  const totalItems = filteredRecords.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  return (
    <div className="min-h-screen font-sans">
      <main className="mx-auto max-w-7xl animate-in fade-in duration-500 p-4 md:p-6">
        {/* --- 1. Header Section --- */}
        <div className="mb-4 flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center space-x-3">
            <div className="rounded-2xl bg-brand-500 p-2.5 text-white shadow-lg">
              <Settings size={26} />
            </div>
            <div>
              <h1 className="text-xl font-semibold uppercase tracking-tight text-slate-700">
                รายการบันทึกขึ้นรูปสินค้า
              </h1>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Molding Production Records
              </p>
            </div>
          </div>
          <button
            onClick={onAddNew}
            className="flex items-center space-x-2 rounded-lg border-b-4 border-blue-900 bg-brand-500 px-5 py-2.5 text-sm font-medium uppercase text-white shadow-md transition-all hover:bg-brand-700 active:scale-95"
          >
            <Plus size={18} />
            <span>เพิ่มบันทึกการขึ้นรูป</span>
          </button>
        </div>

        {/* --- 2. Advance Search Bar --- */}
        <div className="mb-0 overflow-hidden rounded-t-xl border-x border-t border-slate-200 bg-[#e9ecef] shadow-sm">
          <div
            onClick={() => setIsSearchExpanded(!isSearchExpanded)}
            className="flex cursor-pointer items-center justify-between px-4 py-3 transition-colors hover:bg-slate-200/50"
          >
            <div className="flex items-center space-x-2 font-bold text-slate-600">
              <Search size={18} className="text-brand-500" />
              <span className="text-sm">ค้นหา</span>
            </div>
            {isSearchExpanded ? (
              <ChevronUp size={18} />
            ) : (
              <ChevronDown size={18} />
            )}
          </div>

          {isSearchExpanded && (
            <form
              onSubmit={handleSearchSubmit}
              className="animate-in fade-in slide-in-from-top-1 border-t border-slate-200 bg-white px-6 pb-6 pt-6"
            >
              <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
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
                    setTempSearch({
                      ...tempSearch,
                      productCode: e.target.value,
                    })
                  }
                  placeholder="ระบุรหัสสินค้า"
                />
                <SearchInput
                  label="รหัสเครื่องจักร"
                  value={tempSearch.machineCode}
                  onChange={(e) =>
                    setTempSearch({
                      ...tempSearch,
                      machineCode: e.target.value,
                    })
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
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-bold tracking-wider text-slate-600">
                    วันที่ผลิต (จาก - ถึง)
                  </label>
                  {/* Prevent Event Propagation for Date Input */}
                  <div 
                    className="flex items-center space-x-2"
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
                      className="flex-1 rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                    <span className="px-1 text-xs font-bold uppercase text-slate-400">
                      ถึง
                    </span>
                    <input
                      type="date"
                      value={tempSearch.endDate}
                      onChange={(e) =>
                        setTempSearch({
                          ...tempSearch,
                          endDate: e.target.value,
                        })
                      }
                      className="flex-1 rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
              <div className="mt-6 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={clearSearch}
                  className="flex items-center rounded bg-slate-200 px-6 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-300"
                >
                  <RotateCcw size={16} className="mr-1" /> ล้างค่า
                </button>
                <button
                  type="submit"
                  className="flex items-center space-x-2 rounded bg-brand-500 px-8 py-2 text-sm font-bold text-white transition hover:bg-[#005580] shadow-sm"
                >
                  <Search size={16} className="mr-1" /> ค้นหา
                </button>
              </div>
            </form>
          )}
        </div>

        {/* --- 3. Table Section --- */}
        <div className="overflow-hidden rounded-b-xl border border-slate-200 bg-white shadow-md">
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-left">
              <thead>
                <tr className="divide-x divide-slate-300 border-b border-slate-300 bg-[#f1f3f5]">
                  <th className="w-32 px-4 py-3 text-center text-xs font-bold tracking-wider text-slate-600">
                    Job No.
                  </th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600">
                    รหัสสินค้า
                  </th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600">
                    รหัสวัตถุดิบ
                  </th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600">
                    รหัสเครื่องจักร
                  </th>
                  <th className="w-32 px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-slate-600">
                    วันที่ผลิต
                  </th>
                  <th className="w-44 px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-slate-600">
                    เวลาดำเนินการ
                  </th>
                  <th className="w-24 px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-slate-600">
                    กะผลิต
                  </th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600">
                    ผู้บันทึก
                  </th>
                  <th className="w-24 px-4 py-3 text-center text-xs font-bold tracking-wider text-slate-600">
                    Tool
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm font-medium">
                {currentItems.length > 0 ? (
                  currentItems.map((rec) => (
                    <tr
                      key={rec.id}
                      className="divide-x divide-slate-100 transition-colors hover:bg-blue-50/30"
                    >
                      <td className="px-4 py-4 text-center font-bold text-blue-700">
                        {rec.jobNo}
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-bold text-slate-800">
                          {rec.productCode}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        <div className="font-bold text-slate-800">
                          {rec.materialId}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        <div className="font-bold text-blue-700">
                          {rec.machineCode}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-center font-bold text-slate-700">
                        {rec.mfgDate}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <div className="inline-flex items-center space-x-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-black text-slate-600">
                          <Clock size={12} className="text-blue-600" />
                          <span>
                            {rec.startTime} - {rec.endTime} น.
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span
                          className={`rounded-full border px-3 py-1 text-[10px] font-bold ${
                            rec.shift === "A"
                              ? "border-orange-200 bg-orange-50 text-orange-600"
                              : "border-indigo-200 bg-indigo-50 text-indigo-600"
                          }`}
                        >
                          กะ {rec.shift}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-[11px] font-bold text-slate-700">
                          {rec.createdBy.split("@")[0]}
                        </div>
                        <div className="text-[9px] italic text-slate-400">
                          Upd : {rec.updatedBy.split("@")[0]}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={() => onEdit(rec)}
                            title="แก้ไข/ดูรายละเอียดการขึ้นรูป"
                            className="rounded-lg border border-blue-100 bg-blue-50 p-2 text-blue-600 shadow-sm transition-all hover:bg-blue-600 hover:text-white active:scale-90"
                          >
                            <Edit size={14} />
                          </button>
                          <button 
                            title="ลบรายการ"
                            className="rounded-lg border border-red-100 bg-red-50 p-2 text-red-600 shadow-sm transition-all hover:bg-red-600 hover:text-white active:scale-90"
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
                      className="px-6 py-12 text-center font-bold italic text-slate-400"
                    >
                      -- ไม่พบข้อมูลการบันทึกการผลิต --
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* --- 4. Pagination Section --- */}
          {totalItems > 0 && (
            <div className="flex items-center justify-between border-t border-slate-200 bg-[#f8f9fa] px-6 py-4">
              <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                Showing {(currentPageIndex - 1) * itemsPerPage + 1} -{" "}
                {Math.min(currentPageIndex * itemsPerPage, totalItems)} of{" "}
                {totalItems} entries
              </div>
              <div className="flex items-center space-x-1">
                <button
                  onClick={() => setPageIndex((p) => Math.max(1, p - 1))}
                  disabled={currentPageIndex === 1}
                  className="rounded border border-slate-300 bg-white p-2 shadow-sm transition hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4 text-slate-600" />
                </button>
                {[...Array(totalPages)].map((_, index) => (
                  <button
                    key={index + 1}
                    onClick={() => setPageIndex(index + 1)}
                    className={`h-8 w-8 rounded text-xs font-bold transition-all ${
                      currentPageIndex === index + 1
                        ? "bg-brand-500 text-white shadow-md ring-2 ring-blue-100"
                        : "text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
                <button
                  onClick={() =>
                    setPageIndex((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPageIndex === totalPages}
                  className="rounded border border-slate-300 bg-white p-2 shadow-sm transition hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4 text-slate-600" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

const SearchInput: React.FC<SearchInputProps> = ({ label, ...props }) => (
  <div className="space-y-2">
    <label className="text-xs font-bold tracking-wider text-slate-600">
      {label}
    </label>
    <input
      {...props}
      type="text"
      className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm font-semibold outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
    />
  </div>
);

export default ProductMolding;