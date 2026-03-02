import type { Metadata } from "next";
import WarehouseOutboundContent from "./WarehouseOutboundContent";

export const metadata: Metadata = {
  title: "Warehouse Outbound | TPCS",
};

export default function WarehouseOutboundPage() {
  return (
    <div>
      <WarehouseOutboundContent />
    </div>
  );
}
