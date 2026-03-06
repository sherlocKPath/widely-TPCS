import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import type { Metadata } from "next";
import React from "react";
import WarehouseContent from "./WarehouseContent";

export const metadata: Metadata = {
  title: "Warehouse | TPCS",
};

export default function WarehousePage() {
  return (
    <div>
      {/* <PageBreadcrumb pageTitle="Warehouse" /> */}
      <WarehouseContent />
    </div>
  );
}
