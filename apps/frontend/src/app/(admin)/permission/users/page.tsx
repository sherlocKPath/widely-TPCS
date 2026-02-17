import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import type { Metadata } from "next";
import UsersContent from "./UsersContent";

export const metadata: Metadata = {
  title: "Users | TPCS",
};

export default function UsersPage() {
  return (
    <div>
      {/* <PageBreadcrumb pageTitle="Users" /> */}
      <UsersContent />
    </div>
  );
}
