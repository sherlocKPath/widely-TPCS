import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import type { Metadata } from "next";
import React from "react";
import CuttingContent from "./CuttingContent";

export const metadata: Metadata = {
  title: "Cutting | TPCS",
};

export default function CuttingPage() {
  return (
    <div>
      {/* <PageBreadcrumb pageTitle="Cutting (Write-off)" /> */}
      <CuttingContent />
    </div>
  );
}
