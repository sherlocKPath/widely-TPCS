import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import type { Metadata } from "next";
import React from "react";
import MoldingContent from "./MoldingContent";

export const metadata: Metadata = {
  title: "Molding | TPCS",
};

export default function MoldingPage() {
  return (
    <div>
      {/* <PageBreadcrumb pageTitle="Molding Production" /> */}
      <MoldingContent />
    </div>
  );
}
