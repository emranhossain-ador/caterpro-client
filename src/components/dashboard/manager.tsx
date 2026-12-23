"use client";

import { Banknote, CalendarCheck, CircleCheckBig, Hourglass, Inbox, Package } from "lucide-react";
import { StatusChart, TrendChart } from "@/components/charts/charts";
import { PageHeader, StatCard } from "@/components/shared/common";
import { Card, CardTitle } from "@/components/ui/card";
import { useStore } from "@/hooks/use-store";
import { monthlyRevenue, revenue, statusCounts, upcoming } from "@/lib/analytics";
import { day, taka } from "@/lib/formatters";
import { BookingSchedule } from "./booking-schedule";
import { ManagerBookingsView } from "./manager-bookings";
import { ManagerEventsView } from "./manager-events";
import { BookingTable, TransactionTable } from "./tables";
import { PaymentHistoryView } from "./payment-history";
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
  return <ManagerBookingsView />;
}

export function ManagerEvents() {
  return <ManagerEventsView />;
}

export function ManagerCalendar() {
  return <BookingSchedule scope="manager" />;
}

export function ManagerPayments() {
  return <PaymentHistoryView audience="manager" />;
}
