import React, { useState, useMemo } from "react";
import {
  ChevronLeft,
  Edit2,
  Plus,
  Trash2,
  Settings,
  Layers,
  ClipboardList,
  X,
  Save,
  Edit3,
  Package,
} from "lucide-react";

// --- Interfaces ---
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

interface MaterialDetailProps {
  requisitionData: RequisitionItem | null;
  requisitions?: RequisitionItem[];
  setCurrentPage: (page: string) => void;
  onBack: () => void;
}

const MaterialDetail: React.FC<MaterialDetailProps> = ({
  requisitionData,
  requisitions = [],
  setCurrentPage,
  onBack,
}) => {
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editingItem, setEditingItem] = useState<RequisitionItem | null>(null);

  // Logic: Filter requisition items for the same Job Order
  const currentJobItems = useMemo(() => {
    return requisitions.filter(
      (item) => item.jobOrderId === requisitionData?.jobOrderId
    );
  }, [requisitions, requisitionData]);

  const jobStatus =
    requisitionData?.jobOrderId === "J104/0868" ? "กำลังผลิต" : "เบิกวัตถุดิบ";

  const jobOrderId = requisitionData?.jobOrderId || "J104/0868";

  const handleEditClick = (item: RequisitionItem) => {
    setEditingItem(item);
    setShowEditModal(true);
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] pb-20 font-sans text-slate-800">
      {/* --- 1. TOP HEADER BAR --- */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-8 py-5 shadow-sm">
        <div className="flex items-center space-x-4">
          <div className="rounded-xl bg-brand-500 p-2 text-white shadow-lg shadow-blue-200">
            <ClipboardList size={20} />
          </div>
          <div>
            <h1 className="leading-none text-xl font-bold tracking-tight text-slate-800 uppercase">
              Job Order No :{" "}
              <span className="text-blue-700">
                {requisitionData?.jobOrderId || "J104/0868"}
              </span>
            </h1>
            <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
              Management Detail View
            </p>
          </div>
        </div>
        <button
          onClick={onBack}
          className="flex items-center space-x-2 rounded-xl border border-slate-200 bg-white px-6 py-2 text-xs font-bold uppercase text-slate-600 shadow-sm transition-all hover:bg-slate-50 active:scale-95"
        >
          <ChevronLeft size={16} /> <span>Back to list</span>
        </button>
      </div>

      <main className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-500 p-6 lg:p-8">
        {/* --- 2. INFORMATION CARDS --- */}
        <div className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Job Information */}
          <InfoCard
            title="Job Information"
            icon={<Settings size={18} className="text-blue-600" />}
            onEdit={() => console.log("Edit Job Info")}
          >
            <DetailRow
              label="Job No."
              value={jobOrderId}
              color={
                jobStatus === "กำลังผลิต" ? "text-orange-600" : "text-blue-600"
              }
              isStrong
            />
            <DetailRow label="วันที่สั่งผลิต" value="14/08/2568" isStrong />
            <DetailRow label="รหัสสินค้า" value="PP-PL17" isStrong />
            <DetailRow label="จำนวนสั่งผลิต" value="50,000" isStrong />
          </InfoCard>

          {/* Material Information */}
          <InfoCard
            title="Material Information"
            icon={<Layers size={18} className="text-indigo-600" />}
            onEdit={() => console.log("Edit Material Info")}
          >
            <DetailRow
              label="รหัสวัตถุดิบ"
              value={requisitionData?.materialId || "5B660055FB"}
              isStrong
            />
            <DetailRow label="ม้วนยาว" value="500000" />
            <DetailRow label="จำนวนม้วน" value="7 ม้วน" />
          </InfoCard>

          {/* Item Specifications */}
          <InfoCard
            title="Item Specifications"
            icon={<Package size={18} className="text-emerald-600" />}
            onEdit={() => console.log("Edit Item Specs")}
          >
            <DetailRow
              label="กว้างxยาวxสูง"
              value="208 x 263 x 36 mm"
              isStrong
            />
            <DetailRow label="หนา (mm)" value="0.55 mm" />
            <DetailRow label="น้ำหนัก" value="12.5 g" />
          </InfoCard>
        </div>

        {/* --- 3. REQUISITION ITEMS TABLE --- */}
        <div className="mb-10 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
          <div className="flex items-center justify-between border-b border-slate-300 bg-[#f1f3f5] px-8 py-4">
            <h3 className="flex items-center text-sm font-bold uppercase tracking-wider text-slate-700">
              <Layers size={18} className="mr-2" /> รายการเบิกวัตถุดิบ
            </h3>
            <button
              onClick={() => setCurrentPage("requisition")}
              className="flex items-center space-x-2 rounded-lg border-b-4 border-blue-900 bg-brand-500 px-5 py-2.5 text-sm font-medium uppercase text-white shadow-md transition-all hover:bg-brand-700 active:scale-95"
            >
              <Plus size={14} /> <span>เพิ่มรายการเบิก</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr className="divide-x divide-slate-200 text-[11px] font-bold text-slate-500">
                  <th className="w-28 px-6 py-4 text-center">Tool</th>
                  <th className="w-20 px-4 py-4 text-center">ลำดับที่</th>
                  <th className="px-6 py-4">รหัสวัตถุดิบ</th>
                  <th className="px-6 py-4">Lot No.</th>
                  <th className="px-6 py-4 text-center">วันที่ผลิตวัตถุดิบ</th>
                  <th className="px-6 py-4 text-center">จำนวน (ม้วน)</th>
                  <th className="px-6 py-4 text-center">ผลิตสินค้า</th>
                  <th className="px-6 py-4">หมายเหตุ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm font-medium">
                {currentJobItems.map((item, idx) => (
                  <tr
                    key={item.id}
                    className="divide-x divide-slate-100 transition-colors hover:bg-blue-50/20"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => handleEditClick(item)}
                          className="rounded-lg border border-blue-100 bg-blue-50 p-2 text-blue-600 shadow-sm transition-all hover:bg-blue-600 hover:text-white"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={handleDeleteClick}
                          className="rounded-lg border border-red-100 bg-red-50 p-2 text-red-500 shadow-sm transition-all hover:bg-red-600 hover:text-white"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center font-bold text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-800">
                      {item.materialId}
                    </td>
                    <td className="px-6 py-4 text-slate-700">{item.lotNo}</td>
                    <td className="px-6 py-4 text-center text-slate-500">
                      {item.mfgDate}
                    </td>
                    <td className="px-6 py-4 text-center font-bold text-orange-600">
                      {item.qty}
                    </td>
                    <td className="bg-slate-50/50 px-6 py-4 text-center font-bold text-slate-800">
                      {item.productCode}
                    </td>
                    <td className="px-6 py-4 text-xs italic text-slate-400">
                      {item.remark || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* --- MODALS --- */}
      {showEditModal && editingItem && (
        <EditModal
          item={editingItem}
          onClose={() => setShowEditModal(false)}
        />
      )}
      {showDeleteConfirm && (
        <DeleteModal onCancel={() => setShowDeleteConfirm(false)} />
      )}
    </div>
  );
};

// --- Sub-components (Modal & Cards) ---

interface InfoCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onEdit?: () => void;
}

const InfoCard: React.FC<InfoCardProps> = ({
  title,
  icon,
  children,
  onEdit,
}) => (
  <div className="relative rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:shadow-md">
    <div className="mb-4 flex items-center justify-between border-b border-slate-50 pb-3">
      <div className="flex items-center space-x-3">
        {icon}
        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
          {title}
        </h4>
      </div>

      {onEdit && (
        <button
          onClick={onEdit}
          className="rounded-lg bg-blue-600 p-1.5 text-white shadow-md transition-all hover:bg-blue-700 active:scale-90"
        >
          <Edit3 size={14} />
        </button>
      )}
    </div>
    <div className="space-y-3">{children}</div>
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
  color = "text-slate-700",
}) => (
  <div className="group flex items-center justify-between">
    <span className="text-[10px] font-bold uppercase tracking-tighter text-slate-400">
      {label}
    </span>
    <span
      className={`text-sm font-bold ${isStrong ? "font-black" : ""} ${color}`}
    >
      {value || "-"}
    </span>
  </div>
);

interface EditModalProps {
  item: RequisitionItem;
  onClose: () => void;
}

const EditModal: React.FC<EditModalProps> = ({ item, onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
    <div className="w-full max-w-lg animate-in zoom-in-95 overflow-hidden rounded-3xl bg-white shadow-2xl duration-200">
      <div className="flex items-center justify-between bg-brand-500 p-6 text-white">
        <h3 className="flex items-center font-bold uppercase tracking-tight">
          <Edit2 size={18} className="mr-2" /> แก้ไขรายการเบิกวัตถุดิบ
        </h3>
        <button
          onClick={onClose}
          className="rounded-lg p-1 hover:menu-dropdown-badge-active"
        >
          <X size={20} />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-4 p-8">
        <ModalField
          label="รหัสวัตถุดิบ"
          defaultValue={item?.materialId}
        />
        <ModalField label="Lot NO." defaultValue={item?.lotNo} />
        <ModalField
          label="วันที่ผลิตวัตถุดิบ"
          type="date"
          defaultValue={item?.mfgDate}
        />
        <ModalField
          label="จำนวน (ม้วน)"
          type="number"
          defaultValue={item?.qty}
        />
        <ModalField
          label="ผลิตสินค้า"
          className="col-span-2"
          defaultValue={item?.productCode}
        />
        <div className="col-span-2 space-y-1">
          <label className="text-xs font-bold uppercase text-slate-500">
            หมายเหตุ
          </label>
          <textarea
            className="h-24 w-full rounded-xl border border-slate-200 p-3 text-sm font-bold outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            defaultValue={item?.remark}
          ></textarea>
        </div>
      </div>
      <div className="flex justify-end space-x-3 bg-slate-50 p-6">
        <button
          onClick={onClose}
          className="rounded-xl px-6 py-2 font-bold text-slate-500 transition-all hover:bg-slate-100"
        >
          ยกเลิก
        </button>
        <button className="flex items-center space-x-2 rounded-xl bg-blue-600 px-8 py-2 font-bold text-white shadow-lg shadow-blue-200 hover:bg-blue-700">
          <Save size={16} /> <span>บันทึกการแก้ไข</span>
        </button>
      </div>
    </div>
  </div>
);

interface DeleteModalProps {
  onCancel: () => void;
}

const DeleteModal: React.FC<DeleteModalProps> = ({ onCancel }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
    <div className="w-full max-w-xs rounded-3xl bg-white p-8 text-center shadow-2xl">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500">
        <Trash2 size={32} />
      </div>
      <h3 className="mb-2 text-lg font-bold text-slate-800">
        ยืนยันการลบรายการ?
      </h3>
      <p className="mb-6 text-sm text-slate-500">
        หากลบแล้วข้อมูลนี้จะไม่สามารถเรียกคืนได้
      </p>
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={onCancel}
          className="rounded-xl bg-slate-100 py-2.5 font-bold text-slate-500"
        >
          ยกเลิก
        </button>
        <button className="rounded-xl bg-red-600 py-2.5 font-bold text-white shadow-lg shadow-red-200">
          ยืนยัน
        </button>
      </div>
    </div>
  </div>
);

interface ModalFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

const ModalField: React.FC<ModalFieldProps> = ({
  label,
  className = "",
  ...props
}) => (
  <div className={`space-y-1 ${className}`}>
    <label className="text-xs font-bold uppercase text-slate-500">
      {label}
    </label>
    <input
      className="w-full rounded-xl border border-slate-200 p-3 text-sm font-bold outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
      {...props}
    />
  </div>
);

export default MaterialDetail;