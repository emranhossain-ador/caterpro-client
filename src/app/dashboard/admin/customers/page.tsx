import type { Metadata } from "next";
import { CustomersView } from "@/components/dashboard/customers";

export const metadata: Metadata = {
  title: "Customers",
  description: "View customers and manage their roles and account status in CaterPro.",
};

export default function Page() {
  return <CustomersView />;
}
