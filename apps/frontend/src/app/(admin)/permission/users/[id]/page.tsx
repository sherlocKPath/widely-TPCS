import type { Metadata } from "next";
import UserSettingsContent from "./UserSettingsContent";

export const metadata: Metadata = {
  title: "User Settings | TPCS",
};

export default async function UserSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <UserSettingsContent userId={id} />;
}
