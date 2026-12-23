"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Banknote, Clock3, CircleX, ReceiptText, RefreshCw, Wallet } from "lucide-react";
import { EmptyState, PageHeader, SearchInput, StatCard, StatusBadge } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/input";
import {
  ApiRequestError,
  getBookingsForCurrentUser,
  getPaymentsForCurrentUser,
  type BookingRecord,
  type PaymentAttemptStatus,
  type PaymentHistoryRecord,
} from "@/lib/api";
import { day, taka } from "@/lib/formatters";
import { PaymentHistoryTable } from "./tables";

type PaymentAudience = "customer" | "manager" | "admin";

const amountFor = (payments: PaymentHistoryRecord[], statuses: PaymentAttemptStatus[]) =>
  payments.filter((payment) => statuses.includes(payment.status)).reduce((total, payment) => total + payment.amount, 0);

export function PaymentHistoryView({ audience }: { audience: PaymentAudience }) {
  const [payments, setPayments] = useState<PaymentHistoryRecord[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"ALL" | PaymentAttemptStatus>("ALL");
  const [managerId, setManagerId] = useState("");

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const [paymentRows, bookingRows] = await Promise.all([
        getPaymentsForCurrentUser(),
        audience === "admin" ? Promise.resolve([] as BookingRecord[]) : getBookingsForCurrentUser(),
      ]);
      setPayments(paymentRows);
      setBookings(bookingRows);
    } catch (requestError) {
      setError(requestError instanceof ApiRequestError ? requestError.message : "Unable to load payment transactions.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [audience]);

  useEffect(() => {
    void load();
  }, [load]);

  const dueBookings = bookings.filter((booking) =>
    booking.bookingStatus === "COMPLETED" && booking.paymentStatus === "UNPAID",
  );
  const managers = useMemo(() => {
    const unique = new Map<string, string>();
    payments.forEach((payment) => unique.set(payment.managerId, payment.managerName));
    return [...unique.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [payments]);

  const filteredPayments = useMemo(() => {
    const term = search.trim().toLowerCase();
    return payments.filter((payment) =>
      (status === "ALL" || payment.status === status)
      && (!managerId || payment.managerId === managerId)
      && (!term || `${payment.transactionId ?? ""} ${payment.paymentId} ${payment.bookingNumber} ${payment.customerName} ${payment.packageName}`.toLowerCase().includes(term)),
    );
  }, [managerId, payments, search, status]);

  const title = audience === "customer" ? "Payment history" : audience === "manager" ? "Payments and revenue" : "All transactions";
  const description = audience === "customer"
    ? `${taka(amountFor(payments, ["PAID"]))} paid in total. Payment receipts appear here after Stripe confirmation.`
    : audience === "manager"
      ? "Transactions for bookings assigned to your business. Payment status is updated only by Stripe verification."
      : "Stripe payment attempts across all customers, managers, and packages.";

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={description}
        action={<Button type="button" variant="outline" onClick={() => void load(true)} disabled={loading || refreshing}><RefreshCw className={refreshing ? "animate-spin" : ""} /> Refresh</Button>}
      />

      {audience === "customer" && dueBookings.map((booking) => (
        <Card key={booking._id} className="flex flex-wrap items-center justify-between gap-3 border-gold">
          <p className="text-sm"><strong>{taka(booking.totalAmount)}</strong> due for {booking.packageSnapshot.name} ({booking.bookingNumber})</p>
          <Button asChild size="sm"><Link href={`/payment/${booking._id}`}>Pay Now</Link></Button>
        </Card>
      ))}

      {audience === "customer" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total paid" value={taka(amountFor(payments, ["PAID"]))} icon={Wallet} />
          <StatCard label="Pending attempts" value={payments.filter((payment) => payment.status === "PENDING").length} icon={Clock3} />
          <StatCard label="Failed attempts" value={payments.filter((payment) => payment.status === "FAILED").length} icon={CircleX} />
        </div>
      ) : audience === "manager" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total received" value={taka(amountFor(payments, ["PAID"]))} icon={Banknote} />
          <StatCard label="Pending attempts" value={payments.filter((payment) => payment.status === "PENDING").length} icon={Clock3} />
          <StatCard label="Successful payments" value={payments.filter((payment) => payment.status === "PAID").length} icon={ReceiptText} />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total received" value={taka(amountFor(payments, ["PAID"]))} icon={Banknote} />
          <StatCard label="Pending" value={payments.filter((payment) => payment.status === "PENDING").length} icon={Clock3} />
          <StatCard label="Failed" value={payments.filter((payment) => payment.status === "FAILED").length} icon={CircleX} />
          <StatCard label="Payment attempts" value={payments.length} icon={ReceiptText} />
        </div>
      )}

      {error && <p role="alert" className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}

      {audience === "admin" && (
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search transaction, booking, customer, package" className="basis-64" />
          <NativeSelect aria-label="Filter by payment status" className="w-auto" value={status} onChange={(event) => setStatus(event.target.value as "ALL" | PaymentAttemptStatus)}>
            <option value="ALL">All payment statuses</option>
            <option value="PAID">Paid</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
          </NativeSelect>
          <NativeSelect aria-label="Filter by manager" className="w-auto" value={managerId} onChange={(event) => setManagerId(event.target.value)}>
            <option value="">All managers</option>
            {managers.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </NativeSelect>
        </div>
      )}

      {loading ? (
        <div className="space-y-3" aria-busy="true"><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /></div>
      ) : error ? (
        <EmptyState title="Payment transactions could not be loaded" text="Retry to fetch payment details from the API." action={<Button type="button" variant="outline" onClick={() => void load()}>Try again</Button>} />
      ) : (
        <PaymentHistoryTable
          payments={filteredPayments}
          showManager={audience === "admin"}
          title={audience === "customer" ? "Your transactions" : audience === "manager" ? "Business transactions" : "Platform transactions"}
        />
      )}

      {audience === "manager" && dueBookings.length > 0 && (
        <Card>
          <h2 className="mb-3 font-semibold">Completed bookings awaiting customer payment</h2>
          <ul className="divide-y text-sm">
            {dueBookings.map((booking) => (
              <li key={booking._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>{booking.bookingNumber} · {booking.contactInformation.name}<span className="block text-xs text-muted-foreground">{booking.packageSnapshot.name} · {day(booking.eventDate)}</span></span>
                <span className="flex items-center gap-3"><strong>{taka(booking.totalAmount)}</strong><StatusBadge status="unpaid" /></span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
