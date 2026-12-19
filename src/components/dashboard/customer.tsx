"use client";

import Link from "next/link";
import { CalendarCheck, CalendarClock, CircleCheckBig, Clock, Wallet } from "lucide-react";
import { StatusChart } from "@/components/charts/charts";
import { ProfileForm } from "@/components/forms/profile-forms";
import { PackageCard } from "@/components/packages/package-card";
import { EmptyState, PageHeader, StatCard } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { useStore } from "@/hooks/use-store";
import { revenue, statusCounts, upcoming } from "@/lib/analytics";
import { taka } from "@/lib/formatters";
import { isPublic } from "@/services/package.service";
import { BookingManager, BookingTable, TransactionTable } from "./tables";
import { UpcomingList } from "./upcoming";

/** Rendered inside DashboardShell, which guarantees a signed-in user. */
function useMine() {
  const s = useStore();
  const user = s.user!;
  const bookings = s.bookings.filter((b) => b.customerId === user.id);
  const ids = new Set(bookings.map((b) => b.id));
  return { ...s, user, bookings, transactions: s.transactions.filter((t) => ids.has(t.bookingId)) };
}

export function CustomerOverview() {
  const { user, bookings, transactions } = useMine();
  const count = (status: string) => bookings.filter((b) => b.status === status).length;
  return (
    <div className="space-y-5">
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} description="Here is what is happening with your events." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total Bookings" value={bookings.length} icon={CalendarCheck} />
        <StatCard label="Pending Requests" value={count("pending")} icon={Clock} />
        <StatCard label="Confirmed Bookings" value={count("confirmed")} icon={CalendarClock} />
        <StatCard label="Completed Events" value={count("completed")} icon={CircleCheckBig} />
        <StatCard label="Total Amount Paid" value={taka(revenue(transactions))} icon={Wallet} />
      </div>
      <Card className="flex flex-wrap items-center gap-2">
        <span className="mr-2 font-semibold">Quick actions</span>
        <Button asChild size="sm"><Link href="/dashboard/customer/packages">Book a package</Link></Button>
        <Button asChild size="sm" variant="outline"><Link href="/dashboard/customer/bookings">My bookings</Link></Button>
        <Button asChild size="sm" variant="outline"><Link href="/dashboard/customer/wishlist">Saved packages</Link></Button>
        <Button asChild size="sm" variant="outline"><Link href="/dashboard/customer/profile">Edit profile</Link></Button>
      </Card>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <StatusChart title="Booking status" data={statusCounts(bookings)} />
        <UpcomingList bookings={upcoming(bookings)} />
      </div>
      <Card className="min-w-0"><CardTitle>Recent bookings</CardTitle><BookingTable audience="customer" bookings={[...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)} /></Card>
    </div>
  );
}

export function CustomerBookings() {
  const { bookings } = useMine();
  return <><PageHeader title="My bookings" description="Only pending requests can be cancelled." /><BookingManager audience="customer" bookings={bookings} /></>;
}

export function CustomerPayments() {
  const { transactions, bookings } = useMine();
  const due = bookings.filter((b) => b.status === "completed" && b.paymentStatus === "unpaid");
  return (
    <div className="space-y-5">
      <PageHeader title="Payment history" description={`${taka(revenue(transactions))} paid in total.`} />
      {due.map((b) => (
        <Card key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-gold">
          <p className="text-sm"><strong>{taka(b.total)}</strong> due for {b.packageName} ({b.id})</p>
          <Button asChild size="sm"><Link href={`/payment/${b.id}`}>Pay Now</Link></Button>
        </Card>
      ))}
      <TransactionTable transactions={transactions} />
    </div>
  );
}

export function Wishlist() {
  const { user, wishlist, packages } = useMine();
  const saved = packages.filter((p) => isPublic(p) && wishlist[user.id]?.includes(p.id));
  return (
    <>
      <PageHeader title="Saved packages" description="Your shortlist for later." />
      {saved.length ? <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">{saved.map((p) => <PackageCard key={p.id} pkg={p} />)}</div>
        : <EmptyState title="Nothing saved yet" text="Tap the heart on any package to keep it here." action={<Button asChild><Link href="/dashboard/customer/packages">Explore packages</Link></Button>} />}
    </>
  );
}

export function CustomerProfile() {
  const { user } = useMine();
  return <><PageHeader title="Profile" description="Your account details." /><ProfileForm user={user} /></>;
}
