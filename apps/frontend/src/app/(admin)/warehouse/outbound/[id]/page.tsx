import type { Metadata } from "next";
import WarehouseOutboundDetailContent from "./WarehouseOutboundDetailContent";

export const metadata: Metadata = {
  title: "Warehouse Outbound Details | TPCS",
};

export default async function WarehouseOutboundDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);

  return <WarehouseOutboundDetailContent outboundId={decodedId} />;
}
