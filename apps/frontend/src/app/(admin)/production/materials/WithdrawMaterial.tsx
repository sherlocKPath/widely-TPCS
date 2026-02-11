import React, { useState } from "react";
import {
  Save,
  ChevronLeft,
  ClipboardList,
  Calendar,
  Hash,
  Layers,
  FileText,
  ChevronDown,
} from "lucide-react";

// Define interface for form data
interface RequisitionFormData {
  jobOrderId: string;
  productCode: string;
  materialId: string;
  lotNo: string;
  mfgDate: string;
  qty: string | number;
  remark: string;
}

// Define props interface
interface WithdrawMaterialProps {
  onBack: () => void;
  onSubmit: (data: RequisitionFormData) => void;
}

const WithdrawMaterial: React.FC<WithdrawMaterialProps> = ({
  onBack,
  onSubmit,
}) => {
  // Mock fixed job data (In real app, this might come from props or API)
  const fixedJob = {
    id: "J104/0868",
    productCode: "TB-0000PL17-00",
  };

  const [formData, setFormData] = useState<RequisitionFormData>({
    jobOrderId: fixedJob.id,
    productCode: fixedJob.productCode,
    materialId: "",
    lotNo: "",
    mfgDate: "",
    qty: "",
    remark: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Basic validation
    if (!formData.materialId || !formData.lotNo || !formData.qty) {
      alert("กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน");
      return;
    }

    // Call the parent submit handler
    onSubmit({
      ...formData,
      qty: Number(formData.qty),
    });
  };

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  return (
    <div className="min-h-screen pb-20 font-sans text-slate-800">
      <div className="mx-auto max-w-4xl p-4 md:p-6">
        {/* --- Header Section --- */}
        <div className="mb-8 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <button
            onClick={onBack}
            type="button"
            className="group flex items-center text-xs font-bold uppercase tracking-widest text-slate-500 transition-all hover:text-brand-500"
          >
            <div className="mr-3 rounded-xl border border-slate-200 bg-white p-2 shadow-sm group-hover:border-brand-500">
              <ChevronLeft size={18} />
            </div>
            Back to List
          </button>
          <div className="text-right">
            <h2 className="text-2xl font-black uppercase tracking-tight text-slate-800">
              บันทึกการเบิกวัตถุดิบ
            </h2>
            <p className="text-xs font-bold italic text-blue-600">
              Material Requisition Entry
            </p>
          </div>
        </div>

        {/* --- Form Section --- */}
        <form
          onSubmit={handleSubmit}
          className="animate-in fade-in slide-in-from-bottom-4 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl duration-500"
        >
          {/* Form Header */}
          <div className="border-b border-blue-100 bg-blue-50 p-6">
            <div className="flex items-center space-x-3 text-brand-500">
              <ClipboardList className="h-6 w-6" />
              <h2 className="text-lg font-bold uppercase tracking-tight">
                ข้อมูลใบเบิกวัตถุดิบ
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              กรอกข้อมูลรายละเอียดการเบิกวัตถุดิบให้ครบถ้วน
            </p>
          </div>

          <div className="space-y-6 p-8">
            {/* --- Read-only Job Info Section --- */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-100 p-6 shadow-inner">
              <div>
                <label className="mb-2 block text-xs font-black tracking-widest text-slate-500">
                  Job Order No.
                </label>
                <input
                  type="text"
                  readOnly
                  className="w-full cursor-not-allowed rounded-xl border border-slate-300 bg-white p-4 font-black text-blue-700 shadow-sm outline-none focus:ring-0"
                  value={formData.jobOrderId}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-black uppercase tracking-widest text-slate-500">
                  รหัสสินค้า
                </label>
                <input
                  type="text"
                  readOnly
                  className="w-full cursor-not-allowed rounded-xl border border-slate-300 bg-white p-4 font-bold italic text-slate-700 shadow-sm outline-none focus:ring-0"
                  value={formData.productCode}
                />
              </div>
            </div>

            {/* --- Input Fields Grid --- */}
            <div className="grid grid-cols-1 gap-6 pt-2 md:grid-cols-2">
              {/* Material ID */}
              <div>
                <label className="mb-2 flex items-center text-[11px] font-bold uppercase tracking-tight text-slate-500">
                  <Layers className="mr-2 h-4 w-4 text-blue-500" /> รหัสวัตถุดิบ *
                </label>
                <div className="group relative">
                  <select
                    name="materialId"
                    required
                    className="w-full appearance-none rounded-xl border border-gray-300 bg-white p-4 text-sm font-bold shadow-sm outline-none transition-all focus:ring-2 focus:ring-blue-500"
                    value={formData.materialId}
                    onChange={handleInputChange}
                  >
                    <option value="" disabled>
                      เลือกรายการรหัสวัตถุดิบ
                    </option>
                    <option value="5B660055FB">5B660055FB</option>
                    <option value="5B660055FT">5T660055FT</option>
                    <option value="5A660055FA">5A660055FA</option>
                    <option value="5C660055FC">5C660055FC</option>
                    <option value="5D660055FD">5D660055FD</option>
                  </select>
                  <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-500">
                    <ChevronDown size={18} />
                  </div>
                </div>
              </div>

              {/* Lot No */}
              <div>
                <label className="mb-2 flex items-center text-[11px] font-bold tracking-tight text-slate-500">
                  <Hash className="mr-2 h-4 w-4 text-blue-500" /> Lot No. *
                </label>
                <input
                  type="text"
                  name="lotNo"
                  required
                  placeholder="ระบุหมายเลข Lot"
                  className="w-full rounded-xl border border-gray-300 p-4 text-sm font-bold shadow-sm outline-none focus:ring-2 focus:ring-blue-500"
                  value={formData.lotNo}
                  onChange={handleInputChange}
                />
              </div>

              {/* Mfg Date */}
              <div>
                <label className="mb-2 flex items-center text-[11px] font-bold uppercase tracking-tight text-slate-500">
                  <Calendar className="mr-2 h-4 w-4 text-blue-500" />{" "}
                  วันที่ผลิตวัตถุดิบ
                </label>
                <input
                  type="date"
                  name="mfgDate"
                  className="w-full rounded-xl border border-gray-300 p-4 text-sm font-bold shadow-sm outline-none focus:ring-2 focus:ring-blue-500"
                  value={formData.mfgDate}
                  onChange={handleInputChange}
                />
              </div>

              {/* Quantity */}
              <div>
                <label className="mb-2 block text-[11px] font-bold uppercase tracking-tight text-slate-500">
                  จำนวน (ม้วน) *
                </label>
                <input
                  type="number"
                  name="qty"
                  required
                  placeholder="0"
                  className="w-full rounded-xl border border-gray-300 p-4 text-2xl font-black text-blue-600 shadow-sm outline-none focus:ring-2 focus:ring-blue-500"
                  value={formData.qty}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            {/* Remark */}
            <div>
              <label className="mb-2 flex items-center text-[11px] font-bold uppercase tracking-tight text-slate-500">
                <FileText className="mr-2 h-4 w-4 text-blue-500" /> หมายเหตุ /
                REMARK
              </label>
              <textarea
                name="remark"
                rows={3}
                className="w-full rounded-xl border border-gray-300 p-4 text-sm font-bold shadow-sm outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="ระบุข้อมูลเพิ่มเติม (ถ้ามี)"
                value={formData.remark}
                onChange={handleInputChange}
              ></textarea>
            </div>
          </div>

          {/* --- Footer Button --- */}
          <div className="border-t border-gray-100 bg-slate-50 p-8">
            <button
              type="submit"
              className="flex w-full transform items-center justify-center space-x-3 rounded-2xl border-b-4 border-blue-900 bg-brand-500 py-5 text-lg font-black uppercase text-white shadow-xl transition-all hover:scale-[1.01] hover:bg-brand-600 active:scale-95"
            >
              <Save className="h-6 w-6" />
              <span>ยืนยันและบันทึกใบเบิกวัตถุดิบ</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default WithdrawMaterial;