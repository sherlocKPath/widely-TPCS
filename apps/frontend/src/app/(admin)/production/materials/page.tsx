"use client"; 

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import React from "react";
import MaterialList from "./MaterialList"; 

export default function MaterialsPage() {
  const mockRequisitions = [
    { id: 1, jobOrderId: 'J101/001', productCode: 'PC001', materialId: 'MAT01', lotNo: 'L001', mfgDate: '2023-01-01', qty: 10 },
    { id: 2, jobOrderId: 'J101/001', productCode: 'PC001', materialId: 'MAT02', lotNo: 'L002', mfgDate: '2023-01-02', qty: 5 },
    { id: 3, jobOrderId: 'J104/0868', productCode: 'PC002', materialId: 'MAT03', lotNo: 'L003', mfgDate: '2023-01-03', qty: 20 },
  ];

  const handleSetCurrentPage = (page: string) => {
    console.log("Navigating to:", page);
  };

  const handleEdit = (item: any) => {
    console.log("Editing item:", item);
  };

  return (
    <div>
      <PageBreadcrumb pageTitle="Materials List" />
      {/* 1. เพิ่ม Container สีขาวกลับเข้ามา */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/3">
        {/* 2. นำ MaterialList มาใส่ข้างใน */}
        <MaterialList 
          requisitions={mockRequisitions}
          setCurrentPage={handleSetCurrentPage}
          onEdit={handleEdit}
        />
      </div>
    </div>
  );
}