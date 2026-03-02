import type { Metadata } from "next";
import React from "react";
import WarehouseReportContent from "./WarehouseReportContent";

export const metadata: Metadata = {
    title: "Warehouse Report | TPCS",
};

export default function WarehouseReportPage() {
    return (
        <div>
            <WarehouseReportContent />
        </div>
    );
}
