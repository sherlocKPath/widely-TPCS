import type { Metadata } from "next";
import PackSizeContent from "./PackSizeContent";

export const metadata: Metadata = {
  title: "Item Pack Size | TPCS",
};

export default function PackSizePage() {
  return (
    <div>
      <PackSizeContent />
    </div>
  );
}
