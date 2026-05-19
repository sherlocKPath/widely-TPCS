import React from "react";
import { Modal } from "@/components/ui/modal";
import { X, Grid } from "lucide-react";
import { btn } from "@/styles/button";

interface SlotsDetailsModalProps {
    isOpen: boolean;
    onClose: () => void;
    slots: (number | null)[];
    remainderQty?: number | null;
    productCode: string;
    jobNo: string;
}

export default function SlotsDetailsModal({
    isOpen,
    onClose,
    slots,
    remainderQty,
    productCode,
    jobNo,
}: SlotsDetailsModalProps) {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            showCloseButton={false}
            disableClickOutside={true}
            className="max-w-3xl"
        >
            <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
                <div className="flex items-center space-x-3">
                    <Grid size={24} />
                    <h3 className="text-lg font-black tracking-tight uppercase">
                        ข้อมูลรายช่อง
                    </h3>
                </div>
                <button
                    onClick={onClose}
                    className="rounded-full p-2 transition-colors hover:bg-white/10"
                >
                    <X size={24} />
                </button>
            </div>
            <div className="p-8 max-h-[70vh] overflow-y-auto">
                <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-xl bg-slate-50 p-4 border border-slate-100">
                    <div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">รหัสสินค้า</span>
                        <span className="font-bold text-slate-700">{productCode}</span>
                    </div>
                    <div className="mt-3 sm:mt-0 sm:text-right">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">Job No.</span>
                        <span className="font-bold text-blue-600">{jobNo}</span>
                    </div>
                </div>

                <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8">
                    {slots.map((val, i) => (
                        <div
                            key={i}
                            className={`space-y-1 flex flex-col items-center justify-center rounded-xl border ${val ? 'border-brand-200 bg-brand-50' : 'border-slate-100 bg-slate-50'} p-3 text-center`}
                        >
                            <div className={`text-[10px] font-bold uppercase ${val ? 'text-brand-500' : 'text-slate-400'}`}>
                                ช่อง {i + 1}
                            </div>
                            <div className={`text-sm font-black ${val ? 'text-brand-700' : 'text-slate-300'}`}>
                                {val || "-"}
                            </div>
                        </div>
                    ))}
                    {/* เศษ — ต่อท้ายช่องสุดท้าย */}
                    <div
                        className={`space-y-1 flex flex-col items-center justify-center rounded-xl border ${remainderQty ? 'border-amber-300 bg-amber-50' : 'border-slate-100 bg-slate-50'} p-3 text-center`}
                    >
                        <div className={`text-[10px] font-bold uppercase ${remainderQty ? 'text-amber-600' : 'text-slate-400'}`}>
                            เศษ
                        </div>
                        <div className={`text-sm font-black ${remainderQty ? 'text-amber-700' : 'text-slate-300'}`}>
                            {remainderQty || "-"}
                        </div>
                    </div>
                    {(!slots || slots.length === 0) && (
                        <div className="col-span-full py-8 text-center text-sm font-bold text-slate-400">
                            ไม่มีข้อมูลช่อง
                        </div>
                    )}
                </div>
            </div>
            <div className="flex justify-end border-t border-slate-100 bg-slate-50 p-6">
                <button
                    onClick={onClose}
                    className={`${btn.base} ${btn.md} ${btn.secondary}`}
                >
                    ปิดหน้าต่าง
                </button>
            </div>
        </Modal>
    );
}
