"use client";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import React, { useState } from "react";
import ProductMolding from "./Molding";
import MoldingDetail from "./MoldingDetail";

// Define the record type
interface MoldingRecord {
  id: string;
  jobNo: string;
  // ... other fields
}

export default function MoldingPage() {
  const [view, setView] = useState<"list" | "form" | "detail">("list");
  const [selectedRecord, setSelectedRecord] = useState<MoldingRecord | null>(
    null,
  );

  const handleAddNew = () => {
    console.log("Add New Molding Record");
    setView("form");
    setSelectedRecord(null);
  };

  const handleEdit = (record: MoldingRecord) => {
    console.log("Edit Record:", record);
    setSelectedRecord(record);
    setView("detail");
  };

  const getPageTitle = () => {
    switch (view) {
      case "form":
        return "New Molding Record";
      case "detail":
        return "Molding Detail";
      default:
        return "Molding Production";
    }
  };

  return (
    <div>
      {/* <PageBreadcrumb pageTitle={getPageTitle()} /> */}

      {/* ลบกรอบสีขาวที่เคยคลุมอยู่ออก ให้ Component ลูกจัดการเอง */}
      {view === "list" && (
        <ProductMolding onAddNew={handleAddNew} onEdit={handleEdit} />
      )}

      {/* สำหรับหน้า Create และ Detail อาจจะยังคงกรอบไว้ */}
      {(view === "detail" || view === "form") && (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/3">
          {view === "detail" && (
            <MoldingDetail
              moldingData={selectedRecord}
              onBack={() => setView("list")}
            />
          )}

          {view === "form" && (
            <div className="p-10 text-center">
              <h2 className="mb-4 text-xl font-bold">New Molding Record</h2>
              <p className="mb-6 text-gray-500">
                Create Form component will be implemented here.
              </p>
              <button
                onClick={() => setView("list")}
                className="rounded bg-gray-200 px-4 py-2 transition hover:bg-gray-300"
              >
                Back to List
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
