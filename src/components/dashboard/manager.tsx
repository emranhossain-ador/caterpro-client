"use client";

import { useState } from "react";
import Link from "next/link";
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from "date-fns";
import { Banknote, CalendarCheck, ChevronLeft, ChevronRight, CircleCheckBig, Clock, Hourglass, Inbox, Package, ReceiptText } from "lucide-react";
import { BookingActions, Timeline } from "@/components/booking/booking-view";
import { StatusChart, TrendChart } from "@/components/charts/charts";
import { BusinessForm, ProfileForm } from "@/components/forms/profile-forms";
import { EmptyState, PageHeader, StatCard, StatusBadge } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Table } from "@/components/ui/card";
import { Tabs } from "@/components/ui/controls";
import { useStore } from "@/hooks/use-store";
import { monthlyRevenue, revenue, statusCounts, upcoming } from "@/lib/analytics";
import { EVENT_FLOW } from "@/lib/constants";
import { day, taka, titleCase } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { BookingManager, BookingTable, TransactionTable } from "./tables";
import { UpcomingList } from "./upcoming";

function useMine() {
  const s = useStore();
  const user = s.user!;
  return {
    ...s, user,
    packages: s.packages.filter((p) => p.managerId === user.id),
    bookings: s.bookings.filter((b) => b.managerId === user.id),
    transactions: s.transactions.filter((t) => t.managerId === user.id),
  };
}

export function ManagerOverview() {
  const { packages, bookings, transactions } = useMine();
  const count = (status: string) => bookings.filter((b) => b.status === status).length;
  const awaiting = bookings.filter((b) => b.status === "completed" && b.paymentStatus === "unpaid").length;
  const ok = transactions.filter((t) => t.status === "successful");
  return (
    <div className="space-y-5">
      <PageHeader title="Business overview" description="Requests, events and money at a glance." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total Packages" value={packages.length} icon={Package} />
        <StatCard label="Booking Requests" value={count("pending")} icon={Inbox} hint="Awaiting your response" />
        <StatCard label="Confirmed Bookings" value={count("confirmed")} icon={CalendarCheck} />
        <StatCard label="Completed Events" value={count("completed")} icon={CircleCheckBig} />
        <StatCard label="Total Revenue" value={taka(revenue(transactions))} icon={Banknote} hint={`Received from ${ok.length} successful transactions`} />
        <StatCard label="Completed, Awaiting Payment" value={awaiting} icon={Hourglass} />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <TrendChart title="Monthly revenue" data={monthlyRevenue(transactions)} />
        <StatusChart title="Booking status" data={statusCounts(bookings)} />
      </div>
      <Card className="min-w-0"><CardTitle>Recent booking requests</CardTitle><BookingTable audience="manager" bookings={bookings.filter((b) => b.status === "pending")} /></Card>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <UpcomingList bookings={upcoming(bookings)} />
        <Card>
          <CardTitle>Successful transactions</CardTitle>
          {!ok.length ? <p className="text-sm text-muted-foreground">No revenue received yet.</p> : (
            <ul className="divide-y text-sm">{ok.slice(0, 5).map((t) => <li key={t.id} className="flex justify-between gap-3 py-3"><span>{t.customerName}<span className="block text-xs text-muted-foreground">{t.id} · {day(t.date)}</span></span><span className="font-medium">{taka(t.amount)}</span></li>)}</ul>
          )}
        </Card>
      </div>
    </div>
  );
}

export function ManagerBookings() {
  const { bookings } = useMine();
  return <><PageHeader title="Booking requests" description="Accept or reject. The package price is fixed and cannot be changed per booking." /><BookingManager audience="manager" bookings={bookings} /></>;
}

export function ManagerEvents() {
  const { bookings } = useMine();
  const [tab, setTab] = useState("active");
  const events = bookings.filter((b) => EVENT_FLOW.includes(b.status) && (tab === "active" ? b.status !== "completed" : b.status === tab))
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  return (
    <div className="space-y-4">
      <PageHeader title="Events" description="Move each event forward as work progresses. Payment status updates only from the payment system." />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: "active", label: "All active" }, ...EVENT_FLOW.map((s) => ({ value: s, label: titleCase(s) }))]} />
      {!events.length && <EmptyState title="No events in this stage" text="Accepted bookings show up here." />}
      {events.map((b) => (
        <Card key={b.id}>
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold"><Link href={`/booking/${b.id}`} className="hover:underline">{b.packageName}</Link></h2>
              <p className="text-sm text-muted-foreground">{b.customerName} · {day(b.eventDate)} · {b.guests} guests · {b.location}</p>
              <div className="mt-2 flex gap-2"><StatusBadge status={b.status} /><StatusBadge status={b.paymentStatus} /></div>
            </div>
            <BookingActions booking={b} />
          </div>
          <Timeline status={b.status} />
        </Card>
      ))}
    </div>
  );
}

export function ManagerCalendar() {
  const { bookings } = useMine();
  const events = bookings.filter((b) => EVENT_FLOW.includes(b.status));
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const days = eachDayOfInterval({ start: startOfWeek(month), end: endOfWeek(endOfMonth(month)) });
  const inMonth = events.filter((b) => b.eventDate.startsWith(format(month, "yyyy-MM"))).sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  const today = format(new Date(), "yyyy-MM-dd");
  return (
    <div className="space-y-5">
      <PageHeader title="Event calendar" description="Confirmed and in-progress events." />
      <Card className="p-3 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft /></Button>
          <h2 className="heading text-xl" aria-live="polite">{format(month, "MMMM yyyy")}</h2>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={() => setMonth(startOfMonth(new Date()))}>Today</Button>
            <Button variant="outline" size="icon" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight /></Button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border bg-border text-center text-xs">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d} className="bg-muted py-2 font-medium">{d}</div>)}
          {days.map((d) => {
            const iso = format(d, "yyyy-MM-dd");
            return (
              <div key={iso} className={cn("min-h-14 min-w-0 bg-card p-1 sm:min-h-24 sm:text-left", !isSameMonth(d, month) && "text-muted-foreground/50")}>
                <span className={cn("inline-grid size-6 place-items-center rounded-full", iso === today && "bg-gold text-[#1b1406]")}>{format(d, "d")}</span>
                {events.filter((b) => b.eventDate === iso).map((b) => (
                  <Link key={b.id} href={`/booking/${b.id}`} aria-label={`${b.packageName}, ${day(b.eventDate)}`} className="mt-1 block truncate rounded-md bg-[#145c45] px-1 py-0.5 text-[10px] text-white sm:text-xs">
                    <span className="max-sm:hidden">{b.packageName}</span><span className="sm:hidden">{b.guests}</span>
                  </Link>
                ))}
              </div>
            );
          })}
        </div>
      </Card>
      <UpcomingList title={`Events in ${format(month, "MMMM")}`} bookings={inMonth} />
    </div>
  );
}

export function ManagerPayments() {
  const { bookings, transactions } = useMine();
  const awaiting = bookings.filter((b) => b.status === "completed" && b.paymentStatus === "unpaid");
  const ok = transactions.filter((t) => t.status === "successful");
  return (
    <div className="space-y-5">
      <PageHeader title="Payments and revenue" description="Read only. Payments are confirmed by the payment system, never by hand." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total received" value={taka(revenue(transactions))} icon={Banknote} />
        <StatCard label="Pending payments" value={taka(awaiting.reduce((n, b) => n + b.total, 0))} icon={Clock} />
        <StatCard label="Successful transactions" value={ok.length} icon={ReceiptText} />
      </div>
      <Card className="min-w-0">
        <CardTitle>Completed bookings awaiting payment</CardTitle>
        {!awaiting.length ? <EmptyState title="All settled" text="No completed events are waiting for payment." /> : (
          <Table>
            <thead><tr><th>Booking</th><th>Customer</th><th>Event date</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>{awaiting.map((b) => <tr key={b.id}><td><Link className="underline" href={`/booking/${b.id}`}>{b.id}</Link></td><td>{b.customerName}</td><td>{day(b.eventDate)}</td><td>{taka(b.total)}</td><td><StatusBadge status="unpaid" /></td></tr>)}</tbody>
          </Table>
        )}
      </Card>
      <TransactionTable transactions={transactions} />
    </div>
  );
}

export function ManagerProfile() {
  const { user, businesses } = useMine();
  const business = businesses.find((b) => b.managerId === user.id) ?? { managerId: user.id, name: "", description: "", phone: user.phone, address: "", image: "" };
  return (
    <div className="space-y-5">
      <PageHeader title="Business profile" description="Shown to customers on your package pages." />
      <BusinessForm business={business} />
      <ProfileForm user={user} title="Manager information" />
    </div>
  );
}
