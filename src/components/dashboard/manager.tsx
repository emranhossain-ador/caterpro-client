"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Banknote, CalendarCheck, CircleCheckBig, Clock, Hourglass, Inbox, Package, RefreshCw } from "lucide-react";
import { StatusChart, TrendChart } from "@/components/charts/charts";
import { EmptyState, PageHeader, StatCard, StatusBadge } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Skeleton, Table } from "@/components/ui/card";
import { useManagerProfile } from "@/hooks/use-manager-profile";
import { ApiRequestError, getBookingsForCurrentUser, getCateringPackages, getPaymentsForCurrentUser, type BookingRecord, type CateringPackage, type PaymentHistoryRecord } from "@/lib/api";
import { day, taka, timeRange } from "@/lib/formatters";
import { BookingSchedule } from "./booking-schedule";
import { ManagerBookingsView } from "./manager-bookings";
import { ManagerEventsView } from "./manager-events";
import { PaymentHistoryView } from "./payment-history";

const STATUS_LABELS: Record<BookingRecord["bookingStatus"], string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PREPARATION: "Preparation",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

const monthlyPaidRevenue = (payments: PaymentHistoryRecord[]) => {
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const month = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    const key = format(month, "yyyy-MM");
    return {
      label: format(month, "MMM"),
      value: payments
        .filter((payment) => payment.status === "PAID" && payment.paidAt?.slice(0, 7) === key)
        .reduce((sum, payment) => sum + payment.amount, 0),
    };
  });
};

export function ManagerOverview() {
  const profileState = useManagerProfile();
  const hasBusinessProfile = profileState.status === "ready";
  const [packages, setPackages] = useState<CateringPackage[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [payments, setPayments] = useState<PaymentHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async (silent = false) => {
    if (!hasBusinessProfile) return;
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const [packageRows, bookingRows, paymentRows] = await Promise.all([
        getCateringPackages(),
        getBookingsForCurrentUser(),
        getPaymentsForCurrentUser(),
      ]);
      setPackages(packageRows);
      setBookings(bookingRows);
      setPayments(paymentRows);
    } catch (requestError) {
      setError(requestError instanceof ApiRequestError ? requestError.message : "Unable to load your business overview.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [hasBusinessProfile]);

  useEffect(() => {
    if (profileState.status === "ready") {
      void loadOverview();
      return;
    }

    setPackages([]);
    setBookings([]);
    setPayments([]);
    setError(profileState.status === "error" ? profileState.message : "");
    setLoading(profileState.status === "loading");
  }, [profileState, loadOverview]);

  const count = (status: BookingRecord["bookingStatus"]) => bookings.filter((booking) => booking.bookingStatus === status).length;
  const paidPayments = useMemo(() => payments.filter((payment) => payment.status === "PAID"), [payments]);
  const totalReceived = paidPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const awaitingPayment = bookings.filter((booking) => booking.bookingStatus === "COMPLETED" && booking.paymentStatus === "UNPAID");
  const statusData = bookings.length ? (Object.keys(STATUS_LABELS) as BookingRecord["bookingStatus"][])
    .map((status) => ({ label: STATUS_LABELS[status], value: count(status) }))
    .filter((item) => item.value > 0) : [];
  const today = new Date().toISOString().slice(0, 10);
  const upcomingBookings = bookings
    .filter((booking) => ["CONFIRMED", "PREPARATION", "IN_PROGRESS"].includes(booking.bookingStatus) && booking.eventDate.slice(0, 10) >= today)
    .sort((a, b) => `${a.eventDate}${a.eventTime}`.localeCompare(`${b.eventDate}${b.eventTime}`))
    .slice(0, 5);
  const recentBookings = bookings
    .filter((booking) => booking.bookingStatus === "PENDING")
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .slice(0, 5);
  const recentPayments = paidPayments.slice(0, 5);

  if (profileState.status === "error") {
    return (
      <div className="space-y-5">
        <PageHeader title="Business overview" />
        <p role="alert" className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
          {profileState.message}
        </p>
        <Button type="button" variant="outline" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </div>
    );
  }

  if (profileState.status === "missing") {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Welcome to Your Business Dashboard!"
          description="Your dashboard is ready when you are."
        />
        <EmptyState
          title="Your business profile hasn't been created yet"
          text="Set up your business profile to start managing your catering services."
          action={
            <Button asChild>
              <Link href="/dashboard/manager/profile">Create Business Profile</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (profileState.status === "loading" || loading) {
    return (
      <div className="space-y-5" aria-busy="true">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-28" />)}</div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Business overview"
        description={`${profileState.profile.businessName} · Live bookings, upcoming events, packages, and verified payments.`}
        action={<Button type="button" variant="outline" onClick={() => void loadOverview(true)} disabled={refreshing}><RefreshCw className={refreshing ? "animate-spin" : ""} /> Refresh</Button>}
      />
      {error && <p role="alert" className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}



      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total Packages" value={packages.length} icon={Package} />
        <StatCard label="Booking Requests" value={count("PENDING")} icon={Inbox} hint="Awaiting your response" />
        <StatCard label="Confirmed Bookings" value={count("CONFIRMED")} icon={CalendarCheck} />
        <StatCard label="Completed Events" value={count("COMPLETED")} icon={CircleCheckBig} />
        <StatCard label="Total Revenue" value={taka(totalReceived)} icon={Banknote} hint={`From ${paidPayments.length} verified payments`} />
        <StatCard label="Completed, Awaiting Payment" value={awaitingPayment.length} icon={Hourglass} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <TrendChart title="Monthly revenue" data={monthlyPaidRevenue(payments)} />
        <StatusChart title="Booking status" data={statusData} />
      </div>

      <Card className="min-w-0">
        <CardTitle>Recent booking requests</CardTitle>
        {!recentBookings.length ? <EmptyState title={bookings.length ? "No pending booking requests" : "No booking requests yet"} text={bookings.length ? "There are no requests waiting for your response." : "Customer requests for your packages will appear here."} /> : (
          <Table>
            <thead><tr><th>Customer</th><th>Package</th><th>Event date</th><th>Time</th><th>Total</th><th>Status</th><th>Details</th></tr></thead>
            <tbody>{recentBookings.map((booking) => (
              <tr key={booking._id}>
                <td className="min-w-32">{booking.contactInformation.name}<span className="block text-xs text-muted-foreground">{booking.bookingNumber}</span></td>
                <td className="min-w-36">{booking.packageSnapshot.name}</td>
                <td className="whitespace-nowrap">{day(booking.eventDate)}</td>
                <td className="whitespace-nowrap">{timeRange(booking.eventTime, booking.eventEndTime)}</td>
                <td className="whitespace-nowrap">{taka(booking.totalAmount)}</td>
                <td><StatusBadge status={booking.bookingStatus.toLowerCase()} /></td>
                <td><Button asChild size="sm" variant="outline"><Link href={`/booking/${booking._id}`}>View</Link></Button></td>
              </tr>
            ))}</tbody>
          </Table>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardTitle>Upcoming events</CardTitle>
          {!upcomingBookings.length ? <p className="text-sm text-muted-foreground">No confirmed events coming up.</p> : (
            <ul className="divide-y">
              {upcomingBookings.map((booking) => (
                <li key={booking._id}>
                  <Link href={`/booking/${booking._id}`} className="flex items-center justify-between gap-3 rounded-lg py-3 hover:bg-muted">
                    <span className="min-w-0"><span className="block truncate text-sm font-medium">{booking.packageSnapshot.name}</span><span className="text-xs text-muted-foreground">{booking.contactInformation.name} · {day(booking.eventDate)} · {timeRange(booking.eventTime, booking.eventEndTime)}</span></span>
                    <StatusBadge status={booking.bookingStatus.toLowerCase()} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="min-w-0">
          <CardTitle>Successful transactions</CardTitle>
          {!recentPayments.length ? <p className="text-sm text-muted-foreground">No verified payments have been received yet.</p> : (
            <ul className="divide-y text-sm">
              {recentPayments.map((payment) => (
                <li key={payment.paymentId} className="flex justify-between gap-3 py-3">
                  <span className="min-w-0"><Link href={`/booking/${payment.bookingId}`} className="block truncate font-medium hover:underline">{payment.customerName} · {payment.packageName}</Link><span className="block truncate text-xs text-muted-foreground">{payment.transactionId ?? payment.paymentId} · {payment.paidAt ? day(payment.paidAt) : "—"}</span></span>
                  <span className="shrink-0 font-medium">{taka(payment.amount)}</span>
                </li>
              ))}
            </ul>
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
