import type { Metadata } from "next";
import React from "react";
import ProductionReportContent from "./ProductionReportContent";

export const metadata: Metadata = {
    title: "Production Report | TPCS",
};

export default function ProductionReportPage() {
    return (
        <div>
            <ProductionReportContent />
        </div>
    );
}
