import type { Metadata } from "next";
import MachinesContent from "./MachinesContent";

export const metadata: Metadata = {
  title: "Machines | TPCS",
};

export default function MachinesPage() {
  return (
    <div>
      <MachinesContent />
    </div>
  );
}
