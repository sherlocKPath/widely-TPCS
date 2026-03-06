import type { Metadata } from "next";
import MoldingDetailContent from "./MoldingDetailContent";

export const metadata: Metadata = {
  title: "Molding Detail | TPCS",
};

export default async function MoldingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <MoldingDetailContent id={id} />;
}
