import type { Metadata } from "next";
import MaterialDetailContent from "./MaterialDetailContent";

export const metadata: Metadata = {
  title: "Material Requisition | TPCS",
};

export default async function MaterialDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <MaterialDetailContent id={id} />;
}
