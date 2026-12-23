"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye } from "lucide-react";
import { BookingActions } from "@/components/booking/booking-view";
import { EmptyState, Pagination, SearchInput, StatusBadge } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Table } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input, NativeSelect } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { BOOKING_STATUSES } from "@/lib/constants";
import { day, taka, titleCase } from "@/lib/formatters";
import type { Booking, Transaction } from "@/types";
import type { PaymentHistoryRecord } from "@/lib/api";

export function paginate<T>(list: T[], page: number, size = 8) {
  const pages = Math.max(1, Math.ceil(list.length / size));
  const current = Math.min(page, pages);
  return { rows: list.slice((current - 1) * size, current * size), pages, page: current };
}

type Audience = "customer" | "manager" | "admin";

export function BookingTable({ bookings, audience }: { bookings: Booking[]; audience: Audience }) {
  if (!bookings.length) return <EmptyState title="No bookings here" text="Bookings that match will appear in this list." />;
  const customer = audience === "customer";
  return (
    <Table>
      <thead><tr>
        <th>{customer ? "Package" : "Customer"}</th>{!customer && <><th>Package</th><th>Event</th></>}
        <th>Event Date</th><th>Guests</th><th>Total Amount</th><th>Booking Status</th><th>Payment Status</th><th>Actions</th>
      </tr></thead>
      <tbody>
        {bookings.map((b) => (
          <tr key={b.id}>
            <td className="min-w-40 font-medium">{customer ? b.packageName : b.customerName}<span className="block text-xs font-normal text-muted-foreground">{b.id}</span></td>
            {!customer && <><td className="min-w-36">{b.packageName}</td><td className="min-w-40">{b.eventType}<span className="block text-xs text-muted-foreground">{b.location}</span></td></>}
            <td className="whitespace-nowrap">{day(b.eventDate)}</td>
            <td>{b.guests}</td>
            <td className="whitespace-nowrap tabular-nums">{taka(b.total)}</td>
            <td><StatusBadge status={b.status} />{b.issue && <span className="mt-1 block text-xs text-danger">Issue reported</span>}</td>
            <td><StatusBadge status={b.paymentStatus} /></td>
            <td>
              <div className="flex items-center gap-2">
                <Button asChild size="icon" variant="ghost"><Link href={customer ? `/dashboard/customer/bookings/${b.id}` : `/booking/${b.id}`} aria-label={`View ${b.id}`}><Eye /></Link></Button>
                {audience !== "admin" && <BookingActions booking={b} />}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

export function BookingManager({ bookings, audience, initialStatus = "" }: { bookings: Booking[]; audience: Audience; initialStatus?: string }) {
  const { businesses } = useStore();
  const [f, setF] = useState({ search: "", status: initialStatus, payment: "", manager: "", date: "", issues: "" });
  const [page, setPage] = useState(1);
  const set = (patch: Partial<typeof f>) => { setF({ ...f, ...patch }); setPage(1); };
  const term = f.search.toLowerCase();
  const list = bookings.filter((b) =>
    (!term || `${b.id} ${audience === "customer" ? b.packageName : b.customerName}`.toLowerCase().includes(term)) &&
    (!f.status || b.status === f.status) && (!f.payment || b.paymentStatus === f.payment) &&
    (!f.manager || b.managerId === f.manager) && (!f.date || b.eventDate === f.date) && (!f.issues || !!b.issue),
  );
  const view = paginate(list, page);
  return (
    <Card className="min-w-0">
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchInput value={f.search} onChange={(search) => set({ search })} placeholder={audience === "customer" ? "Search by package or ID" : "Search by customer or ID"} className="basis-56" />
        <NativeSelect aria-label="Booking status" className="w-auto" value={f.status} onChange={(e) => set({ status: e.target.value })}>
          <option value="">All statuses</option>{BOOKING_STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Payment status" className="w-auto" value={f.payment} onChange={(e) => set({ payment: e.target.value })}>
          <option value="">All payments</option><option value="unpaid">Unpaid</option><option value="paid">Paid</option>
        </NativeSelect>
        {audience === "admin" && (
          <>
            <NativeSelect aria-label="Manager" className="w-auto" value={f.manager} onChange={(e) => set({ manager: e.target.value })}>
              <option value="">All managers</option>{businesses.map((b) => <option key={b.managerId} value={b.managerId}>{b.name}</option>)}
            </NativeSelect>
            <NativeSelect aria-label="Reported issues" className="w-auto" value={f.issues} onChange={(e) => set({ issues: e.target.value })}>
              <option value="">All bookings</option><option value="1">With reported issues</option>
            </NativeSelect>
          </>
        )}
        <Input type="date" aria-label="Event date" className="w-auto" value={f.date} onChange={(e) => set({ date: e.target.value })} />
        <Button variant="ghost" onClick={() => set({ search: "", status: "", payment: "", manager: "", date: "", issues: "" })}>Clear</Button>
      </div>
      <p className="mb-2 text-xs text-muted-foreground" aria-live="polite">{list.length} bookings</p>
      <BookingTable bookings={view.rows} audience={audience} />
      <Pagination page={view.page} pages={view.pages} onPage={setPage} />
    </Card>
  );
}

export function TransactionTable({ transactions, title = "Transactions", showManager }: { transactions: Transaction[]; title?: string; showManager?: boolean }) {
  const { businesses } = useStore();
  const caterer = (id: string) => businesses.find((b) => b.managerId === id)?.name ?? "—";
  return (
    <Card className="min-w-0">
      <CardTitle>{title}</CardTitle>
      {!transactions.length ? <EmptyState title="No transactions" text="Nothing matches yet." /> : (
        <Table>
          <thead><tr><th>Transaction ID</th><th>Booking</th><th>Customer</th>{showManager && <th>Catering Manager</th>}<th>Amount</th><th>Method</th><th>Date</th><th>Status</th><th><span className="sr-only">Details</span></th></tr></thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id}>
                <td className="font-medium whitespace-nowrap">{t.id}</td><td className="whitespace-nowrap">{t.bookingId}</td><td>{t.customerName}</td>
                {showManager && <td className="min-w-36">{caterer(t.managerId)}</td>}
                <td className="tabular-nums">{taka(t.amount)}</td><td>{t.method}</td><td className="whitespace-nowrap">{day(t.date)}</td><td><StatusBadge status={t.status} /></td>
                <td>
                  <Dialog>
                    <DialogTrigger asChild><Button size="icon" variant="ghost" aria-label={`Details of ${t.id}`}><Eye /></Button></DialogTrigger>
                    <DialogContent title={t.id} description="Transaction details (mock data)">
                      <dl className="space-y-2 text-sm">
                        {[["Booking", t.bookingId], ["Customer", t.customerName], ["Caterer", caterer(t.managerId)], ["Amount", taka(t.amount)], ["Method", t.method], ["Date", day(t.date)], ["Status", titleCase(t.status)]].map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>)}
                      </dl>
                      <Button asChild variant="outline" className="mt-4"><Link href={`/booking/${t.bookingId}`}>Open booking</Link></Button>
                    </DialogContent>
                  </Dialog>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Card>
  );
}

export function PaymentHistoryTable({ payments, showManager = false, title = "Transactions" }: {
  payments: PaymentHistoryRecord[];
  showManager?: boolean;
  title?: string;
}) {
  return (
    <Card className="min-w-0">
      <CardTitle>{title}</CardTitle>
      {!payments.length ? <EmptyState title="No transactions" text="Your Stripe payment attempts will appear here." /> : (
        <Table>
          <thead><tr>
            <th>Transaction / Payment</th><th>Booking</th><th>Customer</th>{showManager && <th>Manager</th>}
            <th>Package</th><th>Amount</th><th>Provider</th><th>Event date</th><th>Payment date</th><th>Status</th><th><span className="sr-only">Details</span></th>
          </tr></thead>
          <tbody>
            {payments.map((payment) => (
              <tr key={payment.paymentId}>
                <td className="max-w-44 truncate font-medium" title={payment.transactionId ?? payment.paymentId}>{payment.transactionId ?? payment.paymentId}</td>
                <td className="whitespace-nowrap"><Link href={`/booking/${payment.bookingId}`} className="underline">{payment.bookingNumber}</Link></td>
                <td className="min-w-32">{payment.customerName}</td>
                {showManager && <td className="min-w-36">{payment.managerName}</td>}
                <td className="min-w-36">{payment.packageName}</td>
                <td className="whitespace-nowrap tabular-nums">{taka(payment.amount)}</td>
                <td className="capitalize">{payment.provider}</td>
                <td className="whitespace-nowrap">{day(payment.eventDate)}</td>
                <td className="whitespace-nowrap">{payment.paidAt ? day(payment.paidAt) : "—"}</td>
                <td><StatusBadge status={payment.status.toLowerCase()} /></td>
                <td>
                  <Dialog>
                    <DialogTrigger asChild><Button size="icon" variant="ghost" aria-label={`Details of payment ${payment.bookingNumber}`}><Eye /></Button></DialogTrigger>
                    <DialogContent title={`Payment · ${payment.bookingNumber}`} description={`${payment.packageName} · ${payment.status.toLowerCase()}`}>
                      <dl className="space-y-2 text-sm">
                        {[
                          ["Payment reference", payment.paymentId],
                          ["Transaction ID", payment.transactionId ?? "Not available until paid"],
                          ["Booking", payment.bookingNumber],
                          ["Customer", payment.customerName],
                          ["Manager", payment.managerName],
                          ["Package", payment.packageName],
                          ["Event date", day(payment.eventDate)],
                          ["Amount", taka(payment.amount)],
                          ["Provider", "Stripe Checkout"],
                          ["Attempt created", payment.createdAt ? day(payment.createdAt) : "—"],
                          ["Paid at", payment.paidAt ? day(payment.paidAt) : "—"],
                          ["Status", titleCase(payment.status.toLowerCase())],
                        ].map(([label, value]) => (
                          <div key={label} className="flex justify-between gap-3"><dt className="shrink-0 text-muted-foreground">{label}</dt><dd className="break-all text-right">{value}</dd></div>
                        ))}
                      </dl>
                      <Button asChild variant="outline" className="mt-4"><Link href={`/booking/${payment.bookingId}`}>Open booking</Link></Button>
                    </DialogContent>
                  </Dialog>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Card>
  );
}
