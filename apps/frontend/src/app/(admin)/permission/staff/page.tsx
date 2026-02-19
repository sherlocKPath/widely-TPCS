import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import type { Metadata } from "next";
import React from "react";
import StaffContent from "./StaffContent";

export const metadata: Metadata = {
  title: "Staff | TPCS",
};

export default function StaffPage() {
  return (
    <div>
       <StaffContent />
    </div>
  );
}
