import React, { useState, useMemo } from "react";
import {
  ChevronLeft,
  Edit2,
  Plus,
  Trash2,
  Save,
  Package,
  Settings,
  Clock,
  ClipboardList,
  Activity,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Edit,
  Edit3,
  X,
  Calendar,
  Layers,
  Monitor,
} from "lucide-react";

// --- Interfaces ---
interface MoldingRecord {
  jobNo: string;
  // Add other fields as needed based on what's passed from parent
}

interface ProductionRoll {
  id: number;
  rollNo: number;
  lotNo: string;
  seq: number;
  mfgDate: string;
  weight: number;
  thicknessBefore: number;
  thicknessAfter: number;
  outputA: number;
  outputB: number;
  scrap: number;
  total: number;
}

interface MoldingDetailProps {
  moldingData: MoldingRecord | null;
  onBack: () => void;
}

const MoldingDetail: React.FC<MoldingDetailProps> = ({ moldingData, onBack }) => {
  const [expandedRoll, setExpandedRoll] = useState<number | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showHeightModal, setShowHeightModal] = useState(false);
  const [tempHeights, setTempHeights] = useState<number[]>([]);
  const [heightSets, setHeightSets] = useState<number[]>([
    98, 98, 98, 98, 98, 98, 98, 98, 98, 98,
  ]);
  const [expandedGroups, setExpandedGroups] = useState<{ [key: string]: boolean }>({});

  const toggleGroup = (groupKey: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupKey]: !prev[groupKey],
    }));
  };

  const [activeModal, setActiveModal] = useState<string | null>(null);
  const closeModal = () => setActiveModal(null);

  const [formData, setFormData] = useState({ yieldA: 0, yieldB: 0 });

  // Height Statistics Calculation
  const heightStats = useMemo(() => {
    if (heightSets.length === 0) return { total: 0, min: 0, max: 0, avg: "0.0" };
    const total = heightSets.reduce((a, b) => a + b, 0);
    return {
      total: total,
      min: Math.min(...heightSets),
      max: Math.max(...heightSets),
      avg: (total / heightSets.length).toFixed(1),
    };
  }, [heightSets]);

  const handleOpenHeightModal = () => {
    setTempHeights([...heightSets]);
    setShowHeightModal(true);
  };

  const addNewHeightField = () => {
    setTempHeights([...tempHeights, 0]);
  };

  const handleSaveHeights = () => {
    setHeightSets([...tempHeights]);
    setShowHeightModal(false);
  };

  // Mock Production Rolls Data
  const [productionRolls] = useState<ProductionRoll[]>([
    {
      id: 1,
      rollNo: 1,
      lotNo: "110825",
      seq: 15,
      mfgDate: "09-08-25",
      weight: 205.4,
      thicknessBefore: 0.55,
      thicknessAfter: 0.5,
      outputA: 618,
      outputB: 1,
      scrap: 0,
      total: 619,
    },
    {
      id: 2,
      rollNo: 2,
      lotNo: "110825",
      seq: 13,
      mfgDate: "09-08-25",
      weight: 205.35,
      thicknessBefore: 0.55,
      thicknessAfter: 0.5,
      outputA: 614,
      outputB: 1,
      scrap: 0,
      total: 615,
    },
    {
      id: 3,
      rollNo: 3,
      lotNo: "130825",
      seq: 10,
      mfgDate: "11-08-25",
      weight: 210.0,
      thicknessBefore: 0.58,
      thicknessAfter: 0.52,
      outputA: 620,
      outputB: 0,
      scrap: 2,
      total: 622,
    },
    {
      id: 4,
      rollNo: 4,
      lotNo: "130825",
      seq: 11,
      mfgDate: "11-08-25",
      weight: 208.5,
      thicknessBefore: 0.58,
      thicknessAfter: 0.52,
      outputA: 615,
      outputB: 2,
      scrap: 1,
      total: 618,
    },
  ]);

  // Group Rolls by Lot No and Mfg Date
  const groupedRolls = useMemo(() => {
    const groups = productionRolls.reduce((acc, roll) => {
      const key = `${roll.lotNo}-${roll.mfgDate}`;
      if (!acc[key]) acc[key] = [];
      acc[key].push(roll);
      return acc;
    }, {} as { [key: string]: ProductionRoll[] });
    return Object.entries(groups);
  }, [productionRolls]);

  // Calculate Totals
  const totals = useMemo(() => {
    return productionRolls.reduce(
      (acc, roll) => ({
        outputA: acc.outputA + roll.outputA,
        outputB: acc.outputB + roll.outputB,
        scrap: acc.scrap + roll.scrap,
        total: acc.total + roll.total,
        weight: acc.weight + roll.weight,
      }),
      { outputA: 0, outputB: 0, scrap: 0, total: 0, weight: 0 }
    );
  }, [productionRolls]);

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans pb-20 text-slate-800">
      {/* --- 1. TOP HEADER BAR --- */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-8 py-5 shadow-sm">
        <div className="flex items-center space-x-4">
          <div className="rounded-xl bg-indigo-600 p-2 text-white shadow-lg shadow-indigo-200">
            <Activity size={20} />
          </div>
          <div>
            <h1 className="leading-none text-xl font-black tracking-tight text-slate-800 uppercase">
              Job No :{" "}
              <span className="text-indigo-700">
                {moldingData?.jobNo || "104/0868"}
              </span>
            </h1>
            <p className="mt-1 text-[10px] font-bold italic uppercase tracking-widest text-slate-400">
              Forming Production Detailed Record
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="flex items-center space-x-2 rounded-xl border border-slate-200 bg-white px-6 py-2 text-xs font-bold uppercase text-slate-600 shadow-sm transition-all hover:bg-slate-50 active:scale-95"
          >
            <ChevronLeft size={16} /> <span>Back To List</span>
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-500 p-6 lg:p-8">
        {/* --- 2. SUMMARY CARDS --- */}
        <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <InfoCard
            title="Production Details"
            icon={<ClipboardList size={18} className="text-blue-600" />}
            onEdit={() => setActiveModal("production details")}
          >
            <DetailRow label="วันที่ผลิต" value="15/08/2568" />
            <DetailRow label="รหัสสินค้า" value="PP-PL17 FB" isStrong />
            <DetailRow
              label="Job No."
              value={moldingData?.jobNo || "J104/0868"}
              isStrong
            />
            <DetailRow
              label="รหัสเครื่องจักร"
              value="MC-VF-1"
              color="text-indigo-600"
              isStrong
            />
          </InfoCard>

          <InfoCard
            title="Quality Standards"
            icon={<Settings size={18} className="text-emerald-600" />}
            onEdit={() => setActiveModal("quality standards")}
          >
            <DetailRow
              label="รหัสวัตถุดิบหลัก"
              value="5B660055FB"
              color="text-blue-600"
            />
            <DetailRow label="ขนาด (กxยxส)" value="208 x 263 x 36 mm" />
            <DetailRow label="ความหนา" value="20.40 micron" isStrong />
            <DetailRow label="สีสินค้า" value="สีดำ" />
          </InfoCard>

          <InfoCard
            title="Production Statistics"
            icon={<Clock size={18} className="text-blue-600" />}
            onEdit={() => setActiveModal("production statistics")}
          >
            <div className="space-y-4 pt-1">
              <div className="flex justify-between items-center rounded-xl border border-slate-100 bg-slate-50 p-3">
                <span className="text-[11px] font-bold uppercase tracking-tight text-slate-500">
                  จำนวนเฟรมต่อม้วน
                </span>
                <span className="text-sm font-black text-slate-700">
                  7,400{" "}
                  <span className="text-[10px] font-normal text-slate-400">
                    Frames
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="mb-1 text-[9px] font-bold uppercase text-slate-400">
                    จำนวนชิ้นต่อเฟรม
                  </p>
                  <p className="text-sm font-black text-slate-700">
                    8 <span className="text-[10px] font-normal">ชิ้น</span>
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="mb-1 text-[9px] font-bold uppercase text-slate-400">
                    เวลาในการผลิตทั้งหมด
                  </p>
                  <p className="text-sm font-black text-slate-700">
                    12 <span className="text-[10px] font-normal">ชม.</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-blue-600 p-4 shadow-lg shadow-blue-100">
                <div>
                  <p className="leading-none text-[10px] font-black uppercase tracking-widest text-blue-100">
                    จำนวนม้วนที่ได้ใน 1 ชม.
                  </p>
                  <p className="mt-1 text-[9px] italic text-blue-200">
                    Average Output Rate
                  </p>
                </div>
                <div className="text-right">
                  <span className="leading-none text-2xl font-black text-white">
                    0.52
                  </span>
                  <p className="mt-1 text-center text-[10px] font-bold uppercase text-blue-100">
                    Rolls/Hr
                  </p>
                </div>
              </div>
            </div>
          </InfoCard>
        </div>

        {/* --- MODAL FOR INFO CARDS --- */}
        {activeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-lg animate-in zoom-in-95 overflow-hidden rounded-[2.5rem] bg-white shadow-2xl duration-300">
              <div className="flex items-center justify-between border-b border-slate-50 bg-brand-500 p-8 text-white">
                <div className="flex items-center space-x-3">
                  {activeModal === "production details" && (
                    <ClipboardList size={22} />
                  )}
                  {activeModal === "quality standards" && (
                    <Settings size={22} />
                  )}
                  {activeModal === "production statistics" && (
                    <Clock size={22} />
                  )}
                  <h3 className="text-lg font-black uppercase tracking-tight">
                    Edit {activeModal}
                  </h3>
                </div>
                <button
                  onClick={closeModal}
                  className="rounded-full p-2 transition-colors hover:menu-dropdown-badge-active"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-6 p-10">
                {activeModal === "production details" && (
                  <div className="space-y-4">
                    <ModalInput
                      label="วันที่ผลิต"
                      type="date"
                      icon={<Calendar size={16} />}
                      defaultValue="2025-08-15"
                    />
                    <ModalInput
                      label="รหัสสินค้า"
                      icon={<Package size={16} />}
                      defaultValue="PP-PL17 FB"
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <ModalInput
                        label="Job No."
                        defaultValue={moldingData?.jobNo || "J104/0868"}
                      />
                      <div className="space-y-1">
                        <label className="ml-1 text-[10px] font-black uppercase text-slate-400">
                          เครื่องจักร
                        </label>
                        <select className="w-full cursor-pointer rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm font-bold outline-none focus:ring-4 focus:ring-blue-500/10">
                          <option>MC-VF-1</option>
                          <option>MC-VF-2</option>
                          <option>MC-VF-3</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {activeModal === "quality standards" && (
                  <div className="space-y-4">
                    <ModalInput
                      label="รหัสวัตถุดิบหลัก"
                      icon={<Layers size={16} />}
                      defaultValue="5B660055FB"
                    />
                    <ModalInput
                      label="ขนาด (กว้าง x ยาว x สูง)"
                      defaultValue="208 x 263 x 36 mm"
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <ModalInput
                        label="ความหนา (Micron)"
                        type="number"
                        defaultValue="20.40"
                      />
                      <ModalInput label="สีสินค้า" defaultValue="สีดำ" />
                    </div>
                  </div>
                )}

                {activeModal === "production statistics" && (
                  <div className="space-y-4">
                    <ModalInput
                      label="จำนวนเฟรมต่อม้วน"
                      type="number"
                      defaultValue="7400"
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <ModalInput
                        label="จำนวนชิ้นต่อเฟรม"
                        type="number"
                        defaultValue="8"
                      />
                      <ModalInput
                        label="เวลาผลิตทั้งหมด (ชม.)"
                        type="number"
                        defaultValue="12"
                      />
                    </div>
                    <div className="flex items-center space-x-4 rounded-3xl border border-blue-100 bg-blue-50 p-5">
                      <Monitor size={20} className="text-blue-600" />
                      <p className="text-[11px] font-bold uppercase leading-tight tracking-tight text-blue-800">
                        ระบบจะคำนวณอัตราเฉลี่ย (0.52 Rolls/Hr)
                        ให้ใหม่อัตโนมัติหลังกดบันทึก
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex space-x-4 border-t border-slate-100 bg-slate-50 p-8 font-sans">
                <button
                  onClick={closeModal}
                  className="flex-1 py-4 text-xs font-black uppercase tracking-widest text-slate-400 transition-all hover:text-slate-600"
                >
                  ยกเลิก
                </button>
                <button className="flex flex-1 items-center justify-center space-x-2 rounded-2xl border-b-4 border-black bg-brand-500 py-4 text-xs font-black uppercase tracking-widest text-white shadow-xl transition-all hover:bg-blue-600 active:scale-95">
                  <Save size={16} /> <span>Save Changes</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* --- 3. PRODUCTION TABLE --- */}
        <div className="mb-10">
          <div className="mb-6 flex items-end justify-between px-2">
            <div>
              <h3 className="flex items-center text-xl font-black uppercase text-slate-800">
                <Activity size={24} className="mr-2 text-indigo-600" />{" "}
                รายละเอียดผลการขึ้นรูปรายม้วน
              </h3>
              <p className="mt-1 text-xs font-bold italic tracking-tight text-slate-400">
                แยกแสดงผลตามล็อตการผลิต (Lot Grouping)
              </p>
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center space-x-2 rounded-2xl border-b-4 border-blue-900 bg-brand-500 px-6 py-3 text-xs font-black text-white shadow-xl hover:bg-blue-800"
            >
              <Plus size={18} /> <span>เพิ่มข้อมูลม้วนใหม่</span>
            </button>
          </div>

          <div className="overflow-hidden rounded-4xl border border-slate-100 bg-white shadow-2xl">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-slate-300 bg-[#f1f3f5]">
                <tr className="divide-x divide-slate-200 text-[10px] font-black tracking-widest text-slate-600">
                  <th className="w-28 px-6 py-4 text-center">Tool</th>
                  <th className="w-20 px-4 py-4 text-center">ม้วนที่</th>
                  <th className="px-6 py-4">Lot No. / Seq</th>
                  <th className="px-6 py-4 text-center">นน.ม้วน (kg)</th>
                  <th className="px-6 py-4 text-center">หนาก่อน/หลัง VAC</th>
                  <th className="px-6 py-4 text-center">วันที่ผลิต</th>
                  <th className="px-6 py-4 text-center">ผลผลิต A</th>
                  <th className="px-6 py-4 text-center">ผลผลิต B</th>
                  <th className="px-6 py-4 text-center">เสีย</th>
                  <th className="px-6 py-4 text-center">รวม (Pcs)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {groupedRolls.map(([groupKey, rolls]) => {
                  const groupOutputA = rolls.reduce((sum, r) => sum + r.outputA, 0);
                  const groupOutputB = rolls.reduce((sum, r) => sum + r.outputB, 0);
                  const groupScrap = rolls.reduce((sum, r) => sum + r.scrap, 0);
                  const groupTotal = rolls.reduce((sum, r) => sum + r.total, 0);
                  const groupWeight = rolls.reduce((sum, r) => sum + r.weight, 0);

                  const isExpanded = expandedGroups[groupKey] !== false;

                  return (
                    <React.Fragment key={groupKey}>
                      {/* Lot Header */}
                      <tr
                        onClick={() => toggleGroup(groupKey)}
                        className="cursor-pointer border-y border-indigo-100/50 bg-indigo-50/50 transition-colors hover:bg-indigo-100/50"
                      >
                        <td colSpan={10} className="px-6 py-2.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                              <div className="flex items-center space-x-2 rounded-lg bg-indigo-600 px-3 py-1 text-[10px] font-black uppercase text-white shadow-sm">
                                <Package size={12} />{" "}
                                <span>Lot: {rolls[0].lotNo}</span>
                              </div>
                            </div>
                            {isExpanded ? (
                              <ChevronUp size={16} className="text-indigo-400" />
                            ) : (
                              <ChevronDown size={16} className="text-indigo-400" />
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Roll Items */}
                      {isExpanded && (
                        <>
                          {rolls.map((roll) => (
                            <React.Fragment key={roll.id}>
                              <tr
                                className={`divide-x divide-slate-100 transition-colors hover:bg-blue-50/30 ${
                                  expandedRoll === roll.id ? "bg-indigo-50/50" : ""
                                }`}
                              >
                                <td className="px-6 py-4 text-center">
                                  <div className="flex justify-center space-x-2">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setExpandedRoll(
                                          expandedRoll === roll.id ? null : roll.id
                                        );
                                      }}
                                      className="rounded-lg border border-slate-100 bg-white p-2 text-slate-400 shadow-sm hover:text-indigo-600"
                                    >
                                      {expandedRoll === roll.id ? (
                                        <ChevronUp size={16} />
                                      ) : (
                                        <Maximize2 size={16} />
                                      )}
                                    </button>
                                    <button className="rounded-lg bg-blue-50 p-2 text-blue-600 transition-all hover:bg-blue-600 hover:text-white active:scale-90">
                                      <Edit2 size={14} />
                                    </button>
                                  </div>
                                </td>
                                <td className="px-4 py-4 text-center font-black text-slate-400">
                                  #{roll.rollNo}
                                </td>
                                <td className="px-6 py-4">
                                  <div className="font-bold text-slate-800">
                                    {roll.lotNo}
                                  </div>
                                  <div className="text-[10px] font-bold italic uppercase text-slate-400">
                                    Seq : {roll.seq}
                                  </div>
                                </td>
                                <td className="bg-blue-50/20 px-6 py-4 text-center font-bold text-blue-700">
                                  {roll.weight}
                                </td>
                                <td className="px-6 py-4 text-center font-medium text-slate-500">
                                  {roll.thicknessBefore} / {roll.thicknessAfter}
                                </td>
                                <td className="px-6 py-4 text-center font-bold italic text-slate-400">
                                  {roll.mfgDate}
                                </td>
                                <td className="px-6 py-4 text-center text-base font-black text-emerald-600">
                                  {roll.outputA}
                                </td>
                                <td className="px-6 py-4 text-center text-base font-black text-orange-600">
                                  {roll.outputB}
                                </td>
                                <td className="px-6 py-4 text-center text-base font-black text-slate-600">
                                  {roll.scrap}
                                </td>
                                <td className="bg-slate-50/30 px-6 py-4 text-center font-black text-slate-800">
                                  {roll.total}
                                </td>
                              </tr>

                              {/* QC Details */}
                              {expandedRoll === roll.id && (
                                <tr>
                                  <td
                                    colSpan={10}
                                    className="border-y border-indigo-100 bg-slate-50/80 px-10 py-6"
                                  >
                                    <div className="animate-in slide-in-from-top-2 duration-300">
                                      <div className="space-y-4">
                                        <h4 className="flex items-center text-xs font-black uppercase text-indigo-700">
                                          <AlertTriangle size={14} className="mr-2" />
                                          ปัญหาที่พบระหว่างกระบวนการ (QC Check) ของม้วน #{roll.rollNo}
                                        </h4>
                                        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-7">
                                          <QCBadge label="กล่องไม่มีรู" checked={true} />
                                          <QCBadge label="กล่องร่องพับไม่ได้" checked={false} />
                                          <QCBadge label="กรอบ" checked={false} />
                                          <QCBadge label="นิ่ม" checked={true} />
                                          <QCBadge label="หน้ากว้างไม่เท่า" checked={false} />
                                          <QCBadge label="เป็นรอยยับ" checked={true} />
                                          <QCBadge label="ม้วนโฟมติด" checked={false} />
                                          <QCBadge label="สีมีปัญหา" checked={false} />
                                          <QCBadge label="พบสิ่งแปลกปลอม" checked={true} />
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          ))}

                          {/* Subtotal Row */}
                          <tr className="border-b-2 border-slate-200 bg-slate-50 font-black">
                            <td
                              colSpan={3}
                              className="px-6 py-3 text-right text-[10px] uppercase tracking-tighter text-slate-400"
                            >
                              Subtotal (Lot {rolls[0].lotNo})
                            </td>
                            <td className="px-6 py-3 text-center font-black text-blue-800">
                              {groupWeight.toFixed(1)}
                            </td>
                            <td colSpan={2} className="bg-slate-100/50"></td>
                            <td className="border-x border-slate-200 px-6 py-3 text-center text-sm text-emerald-600">
                              {groupOutputA.toLocaleString()}
                            </td>
                            <td className="border-x border-slate-200 px-6 py-3 text-center text-sm text-orange-600">
                              {groupOutputB.toLocaleString()}
                            </td>
                            <td className="border-x border-slate-200 px-6 py-3 text-center text-sm text-slate-500">
                              {groupScrap.toLocaleString()}
                            </td>
                            <td className="bg-indigo-50/50 px-6 py-3 text-center text-sm text-slate-900">
                              {groupTotal.toLocaleString()}
                            </td>
                          </tr>
                        </>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>

              {/* Total Footer */}
              <tfoot className="border-t-4 border-slate-900 bg-slate-800 text-white">
                <tr className="divide-x divide-slate-700">
                  <td
                    colSpan={3}
                    className="px-8 py-5 text-right text-[11px] font-black uppercase tracking-widest text-slate-400"
                  >
                    Total All Lots Summation
                  </td>
                  <td className="px-6 py-5 text-center text-lg font-black text-blue-400">
                    {totals.weight.toFixed(1)}
                  </td>
                  <td colSpan={2} className="bg-slate-900/50"></td>
                  <td className="px-6 py-5 text-center text-xl font-black text-emerald-400">
                    {totals.outputA.toLocaleString()}
                  </td>
                  <td className="px-6 py-5 text-center text-xl font-black text-orange-400">
                    {totals.outputB.toLocaleString()}
                  </td>
                  <td className="px-6 py-5 text-center text-xl font-black text-red-400">
                    {totals.scrap.toLocaleString()}
                  </td>
                  <td className="bg-indigo-600 px-6 py-5 text-center text-xl font-black text-white">
                    {totals.total.toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* --- 4. PRODUCTION HEIGHT LOG --- */}
        <div className="mb-8 overflow-hidden rounded-[2.5rem] border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-10 py-6">
            <div className="flex items-center space-x-3 text-sm font-black uppercase tracking-tight text-slate-800">
              <Clock size={20} className="text-blue-600" />
              <span>บันทึกความสูงของตั้งงาน (Every 100 Frames)</span>
            </div>
            <button
              onClick={handleOpenHeightModal}
              className="rounded-xl bg-blue-600 p-2 text-white shadow-md transition-all hover:bg-blue-700 active:scale-90"
            >
              <Edit size={16} />
            </button>
          </div>
          <div className="space-y-8 p-10">
            <div className="grid grid-cols-5 gap-3 md:grid-cols-10">
              {heightSets.map((val, i) => (
                <div
                  key={i}
                  className="flex flex-col items-center rounded-2xl border border-slate-100 bg-gray-50 p-3 shadow-sm"
                >
                  <span className="mb-1 text-[9px] font-black uppercase text-slate-400">
                    Set {i + 1}
                  </span>
                  <span className="text-sm font-black text-blue-600">{val}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-8 text-center md:grid-cols-4">
              <HeightStatItem
                label="รวมทั้งหมด"
                value={heightStats.total}
                color="bg-slate-800 text-white"
              />
              <HeightStatItem
                label="ต่ำสุด (Min)"
                value={heightStats.min}
                color="bg-red-50 border border-red-100 text-red-600"
              />
              <HeightStatItem
                label="สูงสุด (Max)"
                value={heightStats.max}
                color="bg-emerald-50 border border-emerald-100 text-emerald-600"
              />
              <HeightStatItem
                label="เฉลี่ย (Avg)"
                value={heightStats.avg}
                color="bg-blue-600 text-white shadow-lg shadow-blue-100"
              />
            </div>
          </div>
        </div>

        {/* --- MODAL: Height Settings --- */}
        {showHeightModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-4xl animate-in zoom-in-95 overflow-hidden rounded-[2.5rem] bg-white shadow-2xl duration-200">
              <div className="flex items-center justify-between border-b border-slate-100 bg-white p-8">
                <div className="flex items-center space-x-3">
                  <div className="rounded-2xl bg-blue-50 p-2.5 text-blue-600">
                    <Edit2 size={22} />
                  </div>
                  <h3 className="text-xl font-black uppercase tracking-tight text-slate-800">
                    กำหนดตั้งความสูง
                  </h3>
                </div>
                <button
                  onClick={() => setShowHeightModal(false)}
                  className="rounded-full p-2 text-slate-400 hover:bg-slate-100"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="max-h-[60vh] overflow-y-auto p-10">
                <div className="mb-8 grid grid-cols-5 gap-4 md:grid-cols-8">
                  {tempHeights.map((val, idx) => (
                    <div key={idx} className="space-y-1">
                      <label className="ml-1 text-[10px] font-black uppercase text-slate-400">
                        ตั้งที่ {idx + 1}
                      </label>
                      <input
                        type="number"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-center font-bold text-blue-600 outline-none focus:ring-2 focus:ring-blue-500"
                        value={val}
                        onChange={(e) => {
                          const newArr = [...tempHeights];
                          newArr[idx] = Number(e.target.value);
                          setTempHeights(newArr);
                        }}
                      />
                    </div>
                  ))}

                  <div className="flex items-end">
                    <button
                      onClick={addNewHeightField}
                      className="flex h-12.5 w-full items-center justify-center rounded-xl border-2 border-dashed border-slate-300 text-slate-400 transition-all hover:border-blue-400 hover:bg-blue-50 hover:text-blue-500 active:scale-95"
                    >
                      <Plus size={20} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-4 border-t border-slate-200 bg-slate-50 p-8">
                <button
                  onClick={() => setShowHeightModal(false)}
                  className="px-10 py-3.5 font-black uppercase tracking-widest text-slate-400 hover:text-slate-600"
                >
                  ยกเลิก
                </button>
                <button
                  onClick={handleSaveHeights}
                  className="flex items-center space-x-2 rounded-2xl bg-blue-600 px-12 py-3.5 font-black text-white shadow-xl shadow-blue-100 transition-all active:scale-95"
                >
                  <Save size={18} /> <span>บันทึกข้อมูล</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* --- 5. PRODUCTION ISSUES --- */}
        <div className="overflow-hidden rounded-4xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-10 py-6">
            <div className="flex items-center space-x-3 text-sm font-black uppercase tracking-tight text-slate-800">
              <button className="rounded-lg bg-blue-600 p-1.5 text-white shadow-md transition-all hover:bg-blue-700 active:scale-90">
                <Plus size={16} />
              </button>
              <span>ปัญหาที่พบระหว่างกระบวนการผลิต (Production Issues)</span>
            </div>
          </div>
          <div className="p-10">
            <div className="group flex items-start space-x-8">
              <div className="flex flex-col items-center space-y-3 pt-2">
                <button className="rounded-2xl border border-slate-200 bg-white p-3 text-slate-400 shadow-sm transition-all hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600">
                  <Edit2 size={18} />
                </button>
                <button className="rounded-2xl border border-slate-200 bg-white p-3 text-slate-400 shadow-sm transition-all hover:border-red-300 hover:bg-red-50 hover:text-red-500">
                  <Trash2 size={18} />
                </button>
              </div>
              <div className="flex-1">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-xs font-black text-slate-600 shadow-inner">
                      AS
                    </div>
                    <div>
                      <p className="text-[12px] font-black uppercase text-slate-700">
                        Admin Staff
                      </p>
                      <p className="mt-1 text-[10px] font-bold uppercase text-slate-400">
                        21 Jan 2026 • 15:30 น.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="rounded-3xl border border-yellow-100 bg-yellow-50/70 p-8 text-sm font-bold italic leading-relaxed text-slate-700 shadow-inner">
                  ฟิล์มเคลือบไม่ติดกับชิ้นงานในช่วงต้นม้วน
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* --- MODAL: Add New Roll --- */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-4xl animate-in zoom-in-95 overflow-hidden rounded-[2.5rem] bg-white shadow-2xl duration-200">
            <div className="flex items-center justify-between bg-brand-500 p-6 text-white">
              <div className="flex items-center space-x-3">
                <Plus className="rounded-lg menu-dropdown-badge-active p-1.5" />
                <h3 className="font-black uppercase tracking-tight">
                  บันทึกข้อมูลม้วนที่ {productionRolls.length + 1}
                </h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-full p-2 transition-colors hover:menu-dropdown-badge-active"
              >
                <X size={24} />
              </button>
            </div>

            <div className="grid max-h-[75vh] grid-cols-1 gap-8 overflow-y-auto p-10 md:grid-cols-3">
              <div className="space-y-5">
                <h4 className="border-b pb-2 text-sm font-black uppercase text-blue-700">
                  วัตถุดิบและสเปค
                </h4>
                <ModalInput label="Lot No." placeholder="เลข Lot" />
                <ModalInput label="SEQ (ลำดับ)" type="number" placeholder="0" />
                <ModalInput label="วันที่ผลิต" type="date" isHighlight />
                <ModalInput
                  label="น้ำหนักม้วน (KG)"
                  type="number"
                  step="0.1"
                  placeholder="0.00"
                  isHighlight
                />
                <div className="grid grid-cols-2 gap-3">
                  <ModalInput
                    label="ความหนาก่อน VAC"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                  />
                  <ModalInput
                    label="ความหนาหลัง VAC"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="border-b pb-2 text-sm font-black uppercase text-red-600">
                  ปัญหาที่พบ (QC)
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    "กล่องไม่มีรู",
                    "กล่องร่องพับไม่ได้",
                    "กรอบ",
                    "นิ่ม",
                    "หน้ากว้างไม่เท่า",
                    "เป็นรอยยับ",
                    "ม้วนโฟมติด",
                    "สีมีปัญหา",
                    "ฟิล์มเคลือบไม่ติด",
                    "ฟิล์มมีรอยยับ",
                    "ฟิล์มเคลือบไม่ตรง",
                    "การปิดฝาได้",
                    "พบสิ่งแปลกปลอม",
                  ].map((issue) => (
                    <label
                      key={issue}
                      className="flex cursor-pointer items-center space-x-3 rounded-xl border border-transparent bg-slate-50 p-2.5 transition-all hover:border-red-200"
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                      />
                      <span className="text-[11px] font-bold uppercase tracking-tighter text-slate-600">
                        {issue}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="h-fit space-y-6 rounded-4xl border border-slate-200 bg-slate-50 p-6 shadow-inner">
                <h4 className="border-b border-slate-200 pb-3 text-center text-xs font-black tracking-widest uppercase text-slate-800">
                  สรุปผลผลิตม้วนนี้
                </h4>
                <div className="space-y-4">
                  <ModalInput
                    label="ผลผลิต A"
                    type="number"
                    placeholder="0"
                    value={formData.yieldA}
                    onChange={(e) =>
                      setFormData({ ...formData, yieldA: Number(e.target.value) })
                    }
                  />
                  <ModalInput
                    label="ผลผลิต B"
                    type="number"
                    placeholder="0"
                    value={formData.yieldB}
                    onChange={(e) =>
                      setFormData({ ...formData, yieldB: Number(e.target.value) })
                    }
                  />
                  <ModalInput label="เสีย (SCRAP)" type="number" placeholder="0" />
                </div>
                <div className="border-t border-slate-200 pt-6">
                  <label className="ml-1 text-[10px] font-black uppercase tracking-[0.15em] text-indigo-500">
                    ผลผลิตรวม TOTAL (A+B)
                  </label>
                  <div className="group relative mt-2">
                    <input
                      readOnly
                      type="text"
                      className="w-full cursor-default rounded-3xl border-none bg-indigo-600 p-5 text-center text-2xl font-black text-white shadow-lg shadow-indigo-100 outline-none transition-transform"
                      value={(
                        Number(formData.yieldA || 0) +
                        Number(formData.yieldB || 0)
                      ).toLocaleString()}
                    />
                  </div>
                  <p className="mt-3 text-center text-[9px] font-bold italic uppercase tracking-tighter text-slate-400">
                    * ระบบจะคำนวณยอดรวมชิ้นงานให้อัตโนมัติ
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-4 border-t border-slate-200 bg-slate-50 p-8">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-8 py-3.5 font-black uppercase tracking-widest text-slate-400 transition-colors hover:text-slate-600"
              >
                ยกเลิก
              </button>
              <button className="flex items-center space-x-2 rounded-2xl border-b-4 border-blue-900 bg-brand-500 px-12 py-3.5 font-black text-white shadow-xl shadow-blue-100 transition-all active:scale-95">
                <Save size={18} /> <span>ยืนยันบันทึกข้อมูล</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// --- Sub-components ---

interface InfoCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onEdit?: () => void;
}

const InfoCard: React.FC<InfoCardProps> = ({ title, icon, children, onEdit }) => (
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
    <span className={`text-sm font-bold ${isStrong ? "font-black" : ""} ${color}`}>
      {value || "-"}
    </span>
  </div>
);

interface ModalInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon?: React.ReactNode;
  isHighlight?: boolean;
}

const ModalInput: React.FC<ModalInputProps> = ({ label, icon, isHighlight, ...props }) => (
  <div className="space-y-1">
    <label className="ml-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
      {label}
    </label>
    <div className="relative">
      {icon && (
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300">
          {icon}
        </div>
      )}
      <input
        {...props}
        className={`w-full ${icon ? "pl-11" : "px-5"} py-3.5 border border-slate-200 rounded-2xl font-bold text-sm outline-none transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 ${
          isHighlight ? "bg-blue-50 border-blue-200 text-blue-700 shadow-inner" : "bg-slate-50 text-slate-700"
        }`}
      />
    </div>
  </div>
);

interface HeightStatItemProps {
  label: string;
  value: string | number;
  color: string;
}

const HeightStatItem: React.FC<HeightStatItemProps> = ({ label, value, color }) => (
  <div className={`flex flex-col items-center justify-center rounded-2xl p-4 ${color}`}>
    <span className="mb-0.5 text-[10px] font-black uppercase tracking-widest opacity-70">
      {label}
    </span>
    <span className="text-xl font-black">{value}</span>
  </div>
);

interface QCBadgeProps {
  label: string;
  checked: boolean;
}

const QCBadge: React.FC<QCBadgeProps> = ({ label, checked }) => (
  <div
    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-[11px] font-bold ${
      checked
        ? "border-red-200 bg-red-50 text-red-700"
        : "border-slate-100 bg-slate-50 text-slate-400"
    }`}
  >
    {label}
    <div
      className={`h-2 w-2 rounded-full ${
        checked ? "animate-pulse bg-red-500" : "bg-slate-300"
      }`}
    ></div>
  </div>
);

export default MoldingDetail;