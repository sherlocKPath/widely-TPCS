"use client";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import React, { useState } from "react";
import MaterialList from "./MaterialList";
import WithdrawMaterial from "./WithdrawMaterial";
import MaterialDetail from "./MaterialDetail";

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
  const [currentPage, setCurrentPage] = useState<"list" | "create" | "detail">("list");
  const [selectedItem, setSelectedItem] = useState<RequisitionItem | null>(null);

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
    setSelectedItem(item);
    setCurrentPage("detail");
  };

  const handleAddRequisition = (newReq: any) => {
    const newId = requisitions.length > 0 ? Number(requisitions[requisitions.length - 1].id) + 1 : 1;
    const itemToAdd: RequisitionItem = {
      id: newId,
      ...newReq,
      qty: Number(newReq.qty),
    };
    setRequisitions((prev) => [...prev, itemToAdd]);
    setCurrentPage("list");
  };
  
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
      
      {/* ลบกรอบสีขาวที่เคยคลุมอยู่ออก ให้ Component ลูกจัดการเอง */}
      {currentPage === "list" && (
        <MaterialList
          requisitions={requisitions}
          setCurrentPage={handleSetCurrentPage}
          onEdit={handleEdit}
        />
      )}
      
      {/* สำหรับหน้า Create และ Detail อาจจะยังคงกรอบไว้ หรือปรับให้เหมือนกันก็ได้ */}
      {(currentPage === "create" || currentPage === "detail") && (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/3">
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
      )}
    </div>
  );
}