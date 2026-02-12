"use client";
import React, { useState, useMemo, useEffect } from "react";
import {
  Plus,
  Search,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Edit,
} from "lucide-react";
import { masterService } from "@/services/masterService";
import { JobStatusOption } from "@/types/master";

interface RequisitionItem {
  id: string | number;
  jobOrderId: string;
  productCode: string;
  materialId: string;
  lotNo: string;
  mfgDate: string;
  qty: number;
  remark?: string;
}

interface GroupedRequisition {
  jobOrderId: string;
  productCode: string;
  totalQty: number;
  status: string;
  items: RequisitionItem[];
}

interface SearchParams {
  jobNo: string;
  productCode: string;
  matId: string;
  lotNo: string;
  startDate: string;
  endDate: string;
  status: string;
}

interface MaterialListProps {
  requisitions?: RequisitionItem[];
  setCurrentPage: (page: string) => void;
  onEdit: (item: RequisitionItem) => void;
}

const MaterialList: React.FC<MaterialListProps> = ({
  requisitions = [],
  setCurrentPage,
  onEdit,
}) => {
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [expandedJobs, setExpandedJobs] = useState<{ [key: string]: boolean }>(
    {},
  );
  const [jobStatuses, setJobStatuses] = useState<JobStatusOption[]>([]);

  const initialSearchParams: SearchParams = {
    jobNo: "",
    productCode: "",
    matId: "",
    lotNo: "",
    startDate: "",
    endDate: "",
    status: "",
  };

  const [searchParams, setSearchParams] =
    useState<SearchParams>(initialSearchParams);
  const [tempSearch, setTempSearch] =
    useState<SearchParams>(initialSearchParams);
  const [currentPageIndex, setPageIndex] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    let ignore = false;
    masterService
      .getJobStatuses()
      .then((res) => {
        if (!ignore && res.data.success && res.data.data) {
          setJobStatuses(res.data.data);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  const toggleExpand = (jobId: string) => {
    setExpandedJobs((prev) => ({ ...prev, [jobId]: !prev[jobId] }));
  };

  const groupedData: GroupedRequisition[] = useMemo(() => {
    const filtered = requisitions.filter((item) => {
      const matchJob = item.jobOrderId
        ?.toLowerCase()
        .includes(searchParams.jobNo.toLowerCase());
      const matchMat = item.materialId
        ?.toLowerCase()
        .includes(searchParams.matId.toLowerCase());
      return matchJob && matchMat;
    });

    const groups = filtered.reduce(
      (acc, item) => {
        if (!acc[item.jobOrderId]) {
          acc[item.jobOrderId] = {
            jobOrderId: item.jobOrderId,
            productCode: item.productCode,
            totalQty: 0,
            status:
              item.jobOrderId === "J104/0868" ? "กำลังผลิต" : "เบิกวัตถุดิบ",
            items: [],
          };
        }
        acc[item.jobOrderId].totalQty += Number(item.qty);
        acc[item.jobOrderId].items.push(item);
        return acc;
      },
      {} as { [key: string]: GroupedRequisition },
    );

    return Object.values(groups).sort((a, b) =>
      a.jobOrderId.localeCompare(b.jobOrderId),
    );
  }, [requisitions, searchParams]);

  const totalItems = groupedData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const currentGroups = groupedData.slice(
    (currentPageIndex - 1) * itemsPerPage,
    currentPageIndex * itemsPerPage,
  );

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSearchParams(tempSearch);
    setPageIndex(1);
    setIsSearchExpanded(false);
  };

  const handleResetSearch = () => {
    setTempSearch(initialSearchParams);
    setSearchParams(initialSearchParams);
    setPageIndex(1);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">
          รายการเบิกวัตถุดิบ (Material List)
        </h2>
        <button
          onClick={() => setCurrentPage("requisition")}
          className="bg-brand-500 hover:bg-brand-600 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-sm transition active:scale-95"
        >
          <Plus className="h-4 w-4" />
          <span>เพิ่มรายการเบิก</span>
        </button>
      </div>

      {/* Main Content Container */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        {/* Search Header */}
        <div
          onClick={() => setIsSearchExpanded((v) => !v)}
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
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <SearchField
                label="Job No."
                name="jobNo"
                value={tempSearch.jobNo}
                onChange={(e) =>
                  setTempSearch({ ...tempSearch, jobNo: e.target.value })
                }
                placeholder="ระบุเลขที่ Job"
              />
              <SearchField
                label="รหัสสินค้า"
                name="productCode"
                value={tempSearch.productCode}
                onChange={(e) =>
                  setTempSearch({ ...tempSearch, productCode: e.target.value })
                }
                placeholder="ระบุรหัสสินค้า"
              />
              <SearchField
                label="รหัสวัตถุดิบ"
                name="matId"
                value={tempSearch.matId}
                onChange={(e) =>
                  setTempSearch({ ...tempSearch, matId: e.target.value })
                }
                placeholder="รหัสวัตถุดิบ"
              />
              <SearchField
                label="Lot No."
                name="lotNo"
                value={tempSearch.lotNo}
                onChange={(e) =>
                  setTempSearch({ ...tempSearch, lotNo: e.target.value })
                }
                placeholder="ระบุหมายเลข Lot"
              />

              <div className="space-y-1.5">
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
                    className="focus:border-brand-500 w-full rounded-md border border-gray-300 bg-white px-2 py-2 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    value={tempSearch.startDate || ""}
                    onChange={(e) =>
                      setTempSearch({
                        ...tempSearch,
                        startDate: e.target.value,
                      })
                    }
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                  />
                  <span className="text-xs text-gray-400">–</span>
                  <input
                    type="date"
                    className="focus:border-brand-500 w-full rounded-md border border-gray-300 bg-white px-2 py-2 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    value={tempSearch.endDate || ""}
                    onChange={(e) =>
                      setTempSearch({ ...tempSearch, endDate: e.target.value })
                    }
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
                  สถานะ
                </label>
                <select
                  className="focus:border-brand-500 w-full cursor-pointer rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 transition outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  value={tempSearch.status}
                  onChange={(e) =>
                    setTempSearch({ ...tempSearch, status: e.target.value })
                  }
                >
                  <option value="">ทั้งหมด</option>
                  {jobStatuses.map((s) => (
                    <option key={s.statusCode} value={s.statusCode}>
                      {s.statusName}
                    </option>
                  ))}
                  {jobStatuses.length === 0 && (
                    <>
                      <option value="in_production">กำลังผลิต</option>
                      <option value="material_issued">เบิกวัตถุดิบ</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={handleResetSearch}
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

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/2">
              <tr>
                <th className="w-10 px-5 py-3.5"></th>
                <th className="px-5 py-3.5 text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400">
                  Job No.
                </th>
                <th className="px-5 py-3.5 text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  ผลิตสินค้า
                </th>
                <th className="w-32 px-5 py-3.5 text-center text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  รายการเบิก
                </th>
                <th className="w-32 px-5 py-3.5 text-center text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  เบิกรวม (ม้วน)
                </th>
                <th className="px-5 py-3.5 text-center text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  สถานะ
                </th>
                <th className="w-24 px-5 py-3.5 text-center text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400">
                  Tool
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {currentGroups.length > 0 ? (
                currentGroups.map((group) => (
                  <React.Fragment key={group.jobOrderId}>
                    <tr
                      className={`transition hover:bg-blue-50/30 dark:hover:bg-white/2 ${expandedJobs[group.jobOrderId] ? "bg-blue-50/20 dark:bg-white/4" : ""}`}
                    >
                      <td className="px-5 py-4 text-center">
                        <button
                          onClick={() => toggleExpand(group.jobOrderId)}
                          className="hover:text-brand-500 p-1 text-gray-400 transition-colors"
                        >
                          {expandedJobs[group.jobOrderId] ? (
                            <ChevronUp size={16} />
                          ) : (
                            <ChevronDown size={16} />
                          )}
                        </button>
                      </td>
                      <td className="text-brand-600 dark:text-brand-400 px-5 py-4 font-bold">
                        {group.jobOrderId}
                      </td>
                      <td className="px-5 py-4 font-medium text-gray-700 dark:text-gray-300">
                        {group.productCode}
                      </td>
                      <td className="px-5 py-4 text-center text-gray-500 italic dark:text-gray-400">
                        {group.items.length} รายการ
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className="inline-flex items-center justify-center rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-700 dark:bg-orange-500/20 dark:text-orange-400">
                          {group.totalQty}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            group.status === "เบิกวัตถุดิบ"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300"
                              : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300"
                          }`}
                        >
                          {group.status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center">
                          <button
                            onClick={() => onEdit(group.items[0])}
                            className="hover:text-brand-600 dark:hover:text-brand-400 rounded-lg border border-blue-200 p-2 text-blue-500 hover:bg-blue-100 dark:border-blue-700 dark:text-blue-400 dark:hover:bg-blue-800"
                          >
                            <Edit size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expandedJobs[group.jobOrderId] && (
                      <tr>
                        <td
                          colSpan={7}
                          className="bg-gray-50/50 p-4 dark:bg-white/1"
                        >
                          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-gray-100 dark:bg-gray-800">
                                <tr>
                                  <th className="px-4 py-2 text-center font-bold text-gray-600 dark:text-gray-300">
                                    ลำดับ
                                  </th>
                                  <th className="px-4 py-2 font-bold text-gray-600 dark:text-gray-300">
                                    รหัสวัตถุดิบ
                                  </th>
                                  <th className="px-4 py-2 font-bold text-gray-600 dark:text-gray-300">
                                    Lot No.
                                  </th>
                                  <th className="px-4 py-2 text-center font-bold text-gray-600 dark:text-gray-300">
                                    วันที่ผลิต
                                  </th>
                                  <th className="px-4 py-2 text-center font-bold text-gray-600 dark:text-gray-300">
                                    จำนวน
                                  </th>
                                  <th className="px-4 py-2 font-bold text-gray-600 dark:text-gray-300">
                                    หมายเหตุ
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {group.items.map((item, idx) => (
                                  <tr
                                    key={item.id}
                                    className="hover:bg-gray-50 dark:hover:bg-gray-800/50"
                                  >
                                    <td className="px-4 py-2 text-center text-gray-500 dark:text-gray-400">
                                      {idx + 1}
                                    </td>
                                    <td className="px-4 py-2 font-medium text-gray-700 dark:text-gray-200">
                                      {item.materialId}
                                    </td>
                                    <td className="px-4 py-2 text-gray-600 dark:text-gray-400">
                                      {item.lotNo}
                                    </td>
                                    <td className="px-4 py-2 text-center text-gray-600 dark:text-gray-400">
                                      {item.mfgDate}
                                    </td>
                                    <td className="px-4 py-2 text-center font-bold text-orange-600 dark:text-orange-400">
                                      {item.qty}
                                    </td>
                                    <td className="px-4 py-2 text-gray-500 italic dark:text-gray-400">
                                      {item.remark || "-"}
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
                ))
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-12 text-center text-gray-400 italic dark:text-gray-600"
                  >
                    ไม่พบข้อมูลรายการเบิก...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalItems > 0 && (
          <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-6 py-3 dark:border-gray-800 dark:bg-white/2">
            <span className="text-[11px] font-bold tracking-widest text-gray-400 uppercase dark:text-gray-600">
              Showing {(currentPageIndex - 1) * itemsPerPage + 1}–
              {Math.min(currentPageIndex * itemsPerPage, totalItems)} of{" "}
              {totalItems} entries
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPageIndex((p) => Math.max(p - 1, 1))}
                disabled={currentPageIndex === 1}
                className="rounded border border-gray-300 bg-white p-1.5 text-gray-600 shadow-sm transition hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <button
                    key={page}
                    onClick={() => setPageIndex(page)}
                    className={`h-8 w-8 rounded text-xs font-bold transition ${
                      currentPageIndex === page
                        ? "bg-brand-500 text-white shadow-md"
                        : "text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700"
                    }`}
                  >
                    {page}
                  </button>
                ),
              )}
              <button
                onClick={() => setPageIndex((p) => Math.min(p + 1, totalPages))}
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

// Helper Component for Search Input
interface SearchFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

const SearchField: React.FC<SearchFieldProps> = ({ label, ...props }) => (
  <div className="space-y-1.5">
    <label className="text-xs font-bold text-gray-600 dark:text-gray-400">
      {label}
    </label>
    <input
      className="focus:border-brand-500 focus:ring-brand-500 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 transition outline-none focus:ring-1 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      {...props}
    />
  </div>
);

export default MaterialList;
