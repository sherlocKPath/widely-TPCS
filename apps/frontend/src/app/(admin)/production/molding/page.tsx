"use client";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import React, { useState } from "react";
import ProductMolding from "./Molding";
import MoldingDetail from "./MoldingDetail"; // 1. Import MoldingDetail

// 2. กำหนด Type ของ Record ให้ชัดเจน
interface MoldingRecord {
  id: string;
  jobNo: string;
  // ... เพิ่ม field อื่นๆ ตามต้องการ
}

export default function MoldingPage() {
  // 3. เพิ่ม "detail" เข้าไปใน state ของ view
  const [view, setView] = useState<"list" | "form" | "detail">("list");
  const [selectedRecord, setSelectedRecord] = useState<MoldingRecord | null>(null);

  const handleAddNew = () => {
    console.log("Add New Molding Record");
    setView("form");
    setSelectedRecord(null);
  };

  const handleEdit = (record: MoldingRecord) => {
    console.log("Edit Record:", record);
    // 4. แก้ไขตรงนี้: เมื่อกด Edit ให้ set view เป็น "detail"
    setSelectedRecord(record);
    setView("detail"); 
  };
  
  const getPageTitle = () => {
    switch (view) {
      case "form": return "New Molding Record";
      case "detail": return "Molding Detail";
      default: return "Molding Production";
    }
  };

  return (
    <div>
      <PageBreadcrumb pageTitle={getPageTitle()} />
      
      <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/3">
        {/* 5. เพิ่มเงื่อนไขการแสดงผลสำหรับแต่ละ view */}
        {view === "list" && (
          <ProductMolding 
            onAddNew={handleAddNew} 
            onEdit={handleEdit} 
          />
        )}

        {view === "detail" && (
          <MoldingDetail 
            moldingData={selectedRecord}
            onBack={() => setView("list")}
          />
        )}
        
        {view === "form" && (
          <div className="p-10 text-center">
            <h2 className="text-xl font-bold mb-4">
              New Molding Record
            </h2>
            <p className="text-gray-500 mb-6">Create Form component will be implemented here.</p>
            <button 
              onClick={() => setView("list")}
              className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 transition"
            >
              Back to List
            </button>
          </div>
        )}
      </div>
    </div>
  );
}