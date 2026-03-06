import type { Metadata } from "next";
import DemoldDetailContent from "./DemoldDetailContent";

export const metadata: Metadata = {
  title: "Demold Detail | TPCS",
};

export default async function DemoldDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <DemoldDetailContent id={id} />;
}
