"use client";

import Link from "next/link";
import { Banknote, CalendarCheck, CircleCheckBig, Clock, Hourglass, Inbox, Package, ReceiptText } from "lucide-react";
import { StatusChart, TrendChart } from "@/components/charts/charts";
import { EmptyState, PageHeader, StatCard, StatusBadge } from "@/components/shared/common";
import { Card, CardTitle, Table } from "@/components/ui/card";
import { useStore } from "@/hooks/use-store";
import { monthlyRevenue, revenue, statusCounts, upcoming } from "@/lib/analytics";
import { day, taka } from "@/lib/formatters";
import { BookingSchedule } from "./booking-schedule";
import { ManagerBookingsView } from "./manager-bookings";
import { ManagerEventsView } from "./manager-events";
import { BookingTable, TransactionTable } from "./tables";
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
