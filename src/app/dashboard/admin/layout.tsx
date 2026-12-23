import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/shell";

export const metadata: Metadata = { title: "Admin Dashboard" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell role="admin">
      {children}
    </DashboardShell>
  );
}
