import type { Metadata } from "next";
import React from "react";
import MaterialsContent from "./MaterialsContent";

export const metadata: Metadata = {
  title: "Materials | TPCS",
};

export default function MaterialsPage() {
  return (
    <div>
      <MaterialsContent />
    </div>
  );
}
