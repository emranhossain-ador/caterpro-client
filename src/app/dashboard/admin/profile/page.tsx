import type { Metadata } from "next";
import { AdminProfileView } from "@/components/dashboard/admin-profile";

export const metadata: Metadata = {
  title: "Admin Profile",
  description: "Update administrator account information and password.",
};

export default function Page() {
  return <AdminProfileView />;
}
