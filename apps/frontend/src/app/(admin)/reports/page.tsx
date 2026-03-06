import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import type { Metadata } from "next";
import React from "react";
import ReportsContent from "./ReportsContent";

export const metadata: Metadata = {
  title: "Reports | TPCS",
};

export default function ReportsPage() {
  return (
    <div>
      {/* <PageBreadcrumb pageTitle="Reports" /> */}
      <ReportsContent />
    </div>
  );
}
