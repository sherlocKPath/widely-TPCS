import type { Metadata } from "next";
import WarehouseDetailsContent from "./WarehouseDetailsContent";

export const metadata: Metadata = {
  title: "Warehouse Inbound Details | TPCS",
};

export default async function WarehouseDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // รับค่า id (ซึ่งอาจจะเป็นวันที่ 2025-08-15 หรือ UUID ก็ได้ ขึ้นอยู่กับ API)
  const { id } = await params;
  
  // แปลง %-encoding กลับเป็น string ปกติ (เผื่อส่งเป็นวันที่)
  const decodedId = decodeURIComponent(id);

  return <WarehouseDetailsContent inboundId={decodedId} />;
}