import React, { useState, useMemo } from "react";
import { Plus, Edit2, Trash2, Save, X } from "lucide-react";
import { productionService } from "@/services/productionService";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { btn } from "@/styles/button";
import { form } from "@/styles/inputForm";
import { useAuth } from "@/context/AuthContext";

interface IssueItem {
  id: string;
  text: string;
  createdBy: string;
  createdAt: string;
}

interface GeneralIssuesRecordProps {
  productionOrderId: string;
  remark: string | null;
  onSaved?: () => void;
}

export default function GeneralIssuesRecord({ productionOrderId, remark, onSaved }: GeneralIssuesRecordProps) {
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIssue, setEditingIssue] = useState<IssueItem | null>(null);
  const [issueText, setIssueText] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [issueToDelete, setIssueToDelete] = useState<string | null>(null);

  // Parse issues from JSON
  const issues: IssueItem[] = useMemo(() => {
    if (!remark) return [];
    try {
      return JSON.parse(remark) as IssueItem[];
    } catch {
      // Fallback if remark was plain text previously
      return [{
        id: "legacy-1",
        text: remark,
        createdBy: "Unknown",
        createdAt: new Date().toISOString()
      }];
    }
  }, [remark]);

  const handleOpenAdd = () => {
    setEditingIssue(null);
    setIssueText("");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (issue: IssueItem) => {
    setEditingIssue(issue);
    setIssueText(issue.text);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (id: string) => {
    setIssueToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!issueToDelete) return;
    const newIssues = issues.filter(i => i.id !== issueToDelete);
    const success = await saveToBackend(newIssues);
    if (success) {
      setIsDeleteModalOpen(false);
      setIssueToDelete(null);
    }
  };

  const handleSaveModal = async () => {
    if (!issueText.trim()) return;

    let newIssues = [...issues];

    if (editingIssue) {
      newIssues = newIssues.map(i => i.id === editingIssue.id ? { ...i, text: issueText } : i);
    } else {
      const fullName = user ? `${user.fname || ""} ${user.lname || ""}`.trim() : "";
      newIssues.push({
        id: crypto.randomUUID(),
        text: issueText,
        createdBy: fullName || user?.username || "Admin Staff",
        createdAt: new Date().toISOString()
      });
    }

    const success = await saveToBackend(newIssues);
    if (success) {
      setIsModalOpen(false);
    }
  };

  const saveToBackend = async (newIssues: IssueItem[]) => {
    if (!productionOrderId || productionOrderId === "00000000-0000-0000-0000-000000000000") {
      toast.error("โปรดสร้าง Production Order ก่อนบันทึกปัญหา");
      return false;
    }

    try {
      setIsSaving(true);
      const remarkStr = newIssues.length > 0 ? JSON.stringify(newIssues) : null;
      const res = await productionService.saveRemark({ productionOrderId, remark: remarkStr });
      if (res.data.success) {
        toast.success("บันทึกข้อมูลปัญหาเรียบร้อย");
        if (onSaved) onSaved();
        return true;
      } else {
        toast.error(res.data.message || "เกิดข้อผิดพลาด");
        return false;
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "ระบบขัดข้อง");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl overflow-hidden mb-8">
        <div className="px-10 py-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center space-x-3 text-slate-800 font-black uppercase text-sm tracking-tight">
            <button 
              onClick={handleOpenAdd}
              className={`${btn.base} ${btn.primary} ${btn.sm}`}
            >
              <Plus size={16} />
            </button>
            <span>ปัญหาที่พบระหว่างกระบวนการผลิต (Production Issues)</span>
          </div>
        </div>
        <div className="p-10 space-y-6">
          {issues.length === 0 ? (
            <p className="text-center text-slate-400 italic font-bold">ยังไม่มีข้อมูลบันทึกปัญหา</p>
          ) : (
            issues.map((issue) => (
              <div key={issue.id} className="flex items-start space-x-8 group">
                <div className="flex flex-col items-center space-y-3 pt-2">
                  <button 
                    onClick={() => handleOpenEdit(issue)}
                    className={`${btn.icon} ${btn.iconPrimary}`}
                  >
                    <Edit2 size={18} />
                  </button>
                  <button 
                    onClick={() => handleDeleteClick(issue.id)}
                    className={`${btn.icon} ${btn.iconDanger}`}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-yellow-400 text-lg font-bold text-yellow-900 shadow-sm border-2 border-white dark:border-gray-800">
                        {issue.createdBy.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-[12px] font-black text-slate-700 uppercase">
                          {issue.createdBy}
                        </p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">
                          {new Date(issue.createdAt).toLocaleString("th-TH")}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-yellow-50/70 p-8 rounded-3xl border border-yellow-100 text-sm font-bold text-slate-700 leading-relaxed italic shadow-inner">
                    "{issue.text}"
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} showCloseButton={false} className="max-w-2xl border-none !p-0">
        <div className="flex items-center justify-between bg-brand-500 p-6 text-white rounded-t-[20px]">
          <h3 className="font-black uppercase tracking-tight">
            {editingIssue ? "แก้ไขปัญหา" : "เพิ่มปัญหาที่พบ"}
          </h3>
          <button onClick={() => setIsModalOpen(false)} className="rounded-full p-2 hover:bg-white/20">
            <X size={20} />
          </button>
        </div>
        <div className="p-8">
          <div className={form.field}>
            <label className={form.label}>รายละเอียดปัญหา</label>
            <textarea
              className={`${form.input} h-32 resize-none`}
              placeholder="อธิบายปัญหาที่พบ..."
              value={issueText}
              onChange={(e) => setIssueText(e.target.value)}
            />
          </div>
        </div>
        <div className="flex justify-end space-x-4 border-t border-slate-100 bg-slate-50 p-6 rounded-b-[20px]">
          <button onClick={() => setIsModalOpen(false)} className={`${btn.base} ${btn.ghost} ${btn.md}`}>
            ยกเลิก
          </button>
          <button 
            onClick={handleSaveModal} 
            disabled={isSaving}
            className={`${btn.base} ${btn.primary} ${btn.md} px-8 disabled:opacity-50`}
          >
            <Save size={16} /> <span>{isSaving ? "กำลังบันทึก..." : "บันทึก"}</span>
          </button>
        </div>
      </Modal>

      <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} showCloseButton={false} className="max-w-md border-none !p-0">
        <div className="flex items-center justify-between bg-red-600 p-6 text-white rounded-t-[20px]">
          <h3 className="font-black uppercase tracking-tight">
            ยืนยันการลบข้อมูล
          </h3>
          <button onClick={() => setIsDeleteModalOpen(false)} className="rounded-full p-2 hover:bg-white/20">
            <X size={20} />
          </button>
        </div>
        <div className="p-8 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600">
            <Trash2 size={32} />
          </div>
          <p className="text-lg font-bold text-slate-800">คุณต้องการลบปัญหานี้ใช่หรือไม่?</p>
          <p className="text-sm font-medium text-slate-500">ข้อมูลที่ถูกลบจะไม่สามารถกู้คืนได้</p>
        </div>
        <div className="flex justify-end space-x-4 border-t border-slate-100 bg-slate-50 p-6 rounded-b-[20px]">
          <button onClick={() => setIsDeleteModalOpen(false)} className={`${btn.base} ${btn.ghost} ${btn.md}`}>
            ยกเลิก
          </button>
          <button 
            onClick={handleConfirmDelete} 
            disabled={isSaving}
            className={`${btn.base} ${btn.danger} ${btn.md} px-8 disabled:opacity-50`}
          >
            <Trash2 size={16} /> <span>{isSaving ? "กำลังลบ..." : "ยืนยันการลบ"}</span>
          </button>
        </div>
      </Modal>
    </>
  );
}
