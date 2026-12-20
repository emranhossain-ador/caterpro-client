import type { Metadata } from "next";
import { ManagersView } from "@/components/dashboard/managers";

export const metadata: Metadata = {
  title: "Catering Managers",
  description: "Add and manage catering manager accounts in CaterPro.",
};

export default function Page() {
  return <ManagersView />;
}
