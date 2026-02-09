import type { Metadata } from "next";
import PermissionContent from "./PermissionContent";

export const metadata: Metadata = {
  title: "Permission Settings | TPCS",
};

export default async function PermissionPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <PermissionContent roleCode={code} />;
}
