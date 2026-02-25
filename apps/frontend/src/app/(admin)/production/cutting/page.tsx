import type { Metadata } from "next";
import React from "react";
import CuttingContent from "./CuttingContent";

export const metadata: Metadata = {
  title: "Cutting | TPCS",
};

export default function CuttingPage() {
  return (
    <div>
      <CuttingContent />
    </div>
  );
}
