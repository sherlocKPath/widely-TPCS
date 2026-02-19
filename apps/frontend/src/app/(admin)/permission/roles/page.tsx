import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import type { Metadata } from "next";
import RolesContent from "./RolesContent";

export const metadata: Metadata = {
  title: "Roles | TPCS",
};

export default function RolesPage() {
  return (
    <div>
      {/* <PageBreadcrumb pageTitle="Roles" /> */}
      <RolesContent />
    </div>
  );
}
