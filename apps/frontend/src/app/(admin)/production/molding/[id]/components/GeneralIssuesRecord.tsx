import React, { useState, useMemo } from "react";
import { Save, X, Edit2, AlertTriangle, Plus } from "lucide-react";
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
  isReadOnly?: boolean;
  onSaved?: (newRemark: string | null) => void;
}

export default function GeneralIssuesRecord({ productionOrderId, remark, isReadOnly = false, onSaved }: GeneralIssuesRecordProps) {
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIssue, setEditingIssue] = useState<IssueItem | null>(null);
  const [issueText, setIssueText] = useState("");
  const [isSaving, setIsSaving] = useState(false);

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

  const handleOpenEdit = () => {
    if (issues.length > 0) {
      setEditingIssue(issues[0]);
      setIssueText(issues[0].text);
      setIsModalOpen(true);
    }
  };

  const handleSaveModal = async () => {
    if (!issueText.trim()) return;

    let newIssues = [...issues];

    if (editingIssue) {
      newIssues = newIssues.map(i => i.id === editingIssue.id ? { ...i, text: issueText } : i);
    } else {
      const fullName = user ? `${user.fname || ""} ${user.lname || ""}`.trim() : "";
      
      // Fallback for crypto.randomUUID() in non-secure contexts (HTTP IP)
      const uuid = typeof crypto !== 'undefined' && crypto.randomUUID 
        ? crypto.randomUUID() 
        : Math.random().toString(36).substring(2, 11) + '-' + Date.now();

      newIssues.push({
        id: uuid,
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
        if (onSaved) onSaved(remarkStr);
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
            <AlertTriangle size={18} className="text-amber-500" />
            <span>ปัญหาที่พบระหว่างกระบวนการผลิต</span>
          </div>
          {!isReadOnly && (
            <button
              onClick={issues.length > 0 ? handleOpenEdit : handleOpenAdd}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-all hover:bg-amber-50 hover:text-amber-600 active:scale-90"
              title={issues.length > 0 ? "แก้ไขปัญหา" : "เพิ่มปัญหา"}
            >
              {issues.length > 0 ? <Edit2 size={15} /> : <Plus size={16} />}
            </button>
          )}
        </div>
        <div className="p-10 space-y-6">
          {issues.length === 0 ? (
            <p className="text-center text-slate-400 italic font-bold">ยังไม่มีข้อมูลบันทึกปัญหา</p>
          ) : (
            issues.map((issue) => (
              <div key={issue.id} className="flex items-start space-x-8 group">
                <div className="flex-1">
                  <div className="bg-yellow-50/70 p-8 rounded-3xl border border-yellow-100 text-sm font-bold text-slate-700 leading-relaxed shadow-inner">
                    <div className="whitespace-pre-wrap">"{issue.text}"</div>
                    <div className="mt-4 text-[10px] text-yellow-600 font-medium tracking-wide uppercase">
                      บันทึกโดย: {issue.createdBy} เมื่อ {(() => {
                        const d = new Date(issue.createdAt);
                        const dd = String(d.getDate()).padStart(2, "0");
                        const mm = String(d.getMonth() + 1).padStart(2, "0");
                        const yyyy = d.getFullYear();
                        const hh = String(d.getHours()).padStart(2, "0");
                        const mi = String(d.getMinutes()).padStart(2, "0");
                        return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} showCloseButton={false} disableClickOutside={true} className="max-w-2xl">
        <form onSubmit={(e) => { e.preventDefault(); handleSaveModal(); }} className="flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white">
            <h3 className="flex items-center text-lg font-black tracking-tight uppercase">
              {editingIssue ? (
                <AlertTriangle size={18} className="mr-2" />
              ) : (
                <Plus size={18} className="mr-2" />
              )}
              {editingIssue ? "ปัญหาที่พบระหว่างกระบวนการผลิต" : "เพิ่มปัญหาที่พบ"}
            </h3>
            <button type="button" onClick={() => setIsModalOpen(false)} className="rounded-full p-2 transition-colors hover:bg-white/20">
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
          <div className="flex space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800">
            <button type="button" onClick={() => setIsModalOpen(false)} className={`${btn.base} ${btn.md} ${btn.secondary} flex-1 uppercase`}>
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isSaving || !issueText.trim()}
              className={`${btn.base} ${btn.md} ${btn.primary} flex-1 uppercase`}
            >
              <Save size={16} className="mr-2" />
              <span>{isSaving ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</span>
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
