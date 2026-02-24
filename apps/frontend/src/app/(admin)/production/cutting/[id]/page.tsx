import type { Metadata } from "next";
import CuttingDetailContent from "./CuttingDetailContent";

export const metadata: Metadata = {
  title: "Cutting Detail | TPCS",
};

export default async function CuttingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <CuttingDetailContent id={id} />;
}
