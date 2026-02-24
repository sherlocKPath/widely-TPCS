import type { Metadata } from "next";
import React from "react";
import DashboardContent from "./DashboardContent";

export const metadata: Metadata = {
  title: "Dashboard | TPCS",
};

export default function DashboardPage() {
  return (
    <div>
      <DashboardContent />
    </div>
  );
}
