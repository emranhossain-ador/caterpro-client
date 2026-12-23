import { DashboardLoader } from "@/components/dashboard/dashboard-loader";

/** Full-screen responsive fallback while any route segment is loading. */
export default function Loading() {
  return (
    <DashboardLoader
      title="Preparing your CaterPro experience"
      message="Loading packages, bookings and event details…"
    />
  );
}
