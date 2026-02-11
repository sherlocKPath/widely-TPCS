"use client";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import React, { useState } from "react";
import MaterialList from "./MaterialList";
import WithdrawMaterial from "./WithdrawMaterial";
import MaterialDetail from "./MaterialDetail";

// Interface สำหรับข้อมูล Requisition (ควรแยกไปไว้ไฟล์ types กลางถ้าใช้หลายที่)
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

export default function MaterialsPage() {
  // เพิ่ม 'detail' เข้าไปใน type
  const [currentPage, setCurrentPage] = useState<"list" | "create" | "detail">("list");
  
  // สร้าง state เก็บ item ที่ถูกเลือกเพื่อส่งไปหน้า detail
  const [selectedItem, setSelectedItem] = useState<RequisitionItem | null>(null);

  // Mock Data เบื้องต้น
  const [requisitions, setRequisitions] = useState<RequisitionItem[]>([
    {
      id: 1,
      jobOrderId: "J101/001",
      productCode: "PC001",
      materialId: "MAT01",
      lotNo: "L001",
      mfgDate: "2023-01-01",
      qty: 10,
    },
    {
      id: 2,
      jobOrderId: "J101/001",
      productCode: "PC001",
      materialId: "MAT02",
      lotNo: "L002",
      mfgDate: "2023-01-02",
      qty: 5,
    },
    {
      id: 3,
      jobOrderId: "J104/0868",
      productCode: "PC002",
      materialId: "MAT03",
      lotNo: "L003",
      mfgDate: "2023-01-03",
      qty: 20,
    },
  ]);

  const handleSetCurrentPage = (page: string) => {
    if (page === "requisition") {
      setCurrentPage("create");
    } else {
      setCurrentPage("list");
    }
  };

  const handleEdit = (item: RequisitionItem) => {
    // เก็บ item ที่กดเลือก แล้วพาไปหน้า detail
    setSelectedItem(item);
    setCurrentPage("detail");
  };

  const handleAddRequisition = (newReq: any) => {
    // สร้าง ID ใหม่แบบง่ายๆ (ของจริงควรมาจาก Backend)
    const newId = requisitions.length > 0 ? Number(requisitions[requisitions.length - 1].id) + 1 : 1;
    
    const itemToAdd: RequisitionItem = {
      id: newId,
      ...newReq,
      qty: Number(newReq.qty), // แปลงให้แน่ใจว่าเป็น number
    };

    setRequisitions((prev) => [...prev, itemToAdd]);
    setCurrentPage("list"); // บันทึกเสร็จกลับไปหน้ารายการ
  };
  
  // Helper สำหรับเปลี่ยน Title ตามหน้า
  const getPageTitle = () => {
    switch (currentPage) {
      case "create": return "Material Requisition";
      case "detail": return "Material Detail";
      default: return "Materials List";
    }
  };

  return (
    <div>
      <PageBreadcrumb pageTitle={getPageTitle()} />
      
      <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/3">
        {currentPage === "list" && (
          <MaterialList
            requisitions={requisitions}
            setCurrentPage={handleSetCurrentPage}
            onEdit={handleEdit}
          />
        )}
        
        {currentPage === "create" && (
          <WithdrawMaterial 
            onBack={() => setCurrentPage("list")}
            onSubmit={handleAddRequisition}
          />
        )}

        {currentPage === "detail" && (
          <MaterialDetail 
            requisitionData={selectedItem}
            requisitions={requisitions}
            setCurrentPage={handleSetCurrentPage}
            onBack={() => setCurrentPage("list")}
          />
        )}
      </div>
    </div>
  );
}