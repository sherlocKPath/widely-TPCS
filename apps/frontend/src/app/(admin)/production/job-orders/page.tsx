import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import type { Metadata } from "next";
import React from "react";
import JobOrdersContent from "./JobOrdersContent";

export const metadata: Metadata = {
  title: "Job Orders | TPCS",
};

export default function JobOrdersPage() {
  return (
    <div>
      {/* <PageBreadcrumb pageTitle="Job Orders" /> */}
      <JobOrdersContent />
    </div>
  );
}
