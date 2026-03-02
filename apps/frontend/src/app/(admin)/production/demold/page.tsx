import type { Metadata } from "next";
import React from "react";
import DemoldContent from "./DemoldContent";

export const metadata: Metadata = {
  title: "Demold | TPCS",
};

export default function DemoldPage() {
  return (
    <div>
      <DemoldContent />
    </div>
  );
}
