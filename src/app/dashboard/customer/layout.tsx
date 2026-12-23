import type { Metadata } from "next";
import { Assistant } from "@/components/chat/assistant";
import { DashboardShell } from "@/components/dashboard/shell";

export const metadata: Metadata = { title: "Customer Dashboard" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell role="customer">
      {children}
      <Assistant />
    </DashboardShell>
  );
}
