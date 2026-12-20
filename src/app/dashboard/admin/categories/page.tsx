import type { Metadata } from "next";
import { CategoriesView } from "@/components/dashboard/admin/categories";

export const metadata: Metadata = {
  title: "Categories",
  description: "Create and view catering categories in CaterPro.",
};

export default function Page() {
  return <CategoriesView />;
}
