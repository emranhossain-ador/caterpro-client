import type { Metadata } from "next";
import { ManagerProfileView } from "@/components/dashboard/manager/profile";

export const metadata: Metadata = {
  title: "Business Profile",
  description: "Manage your catering business details and manager information.",
};

export default function Page() {
  return <ManagerProfileView />;
}
