"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Lock, TriangleAlert, CircleCheckBig } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog, EmptyState, StatusBadge } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Skeleton } from "@/components/ui/card";
import { useStore } from "@/hooks/use-store";
import { EVENT_FLOW } from "@/lib/constants";
import { day, taka, titleCase } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { canCancel, canPay, canRespond, nextStatus } from "@/services/booking.service";
import type { Booking } from "@/types";

export function Timeline({ status }: { status: Booking["status"] }) {
  const at = EVENT_FLOW.indexOf(status);
  if (at < 0)
    return <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">{status === "pending" ? "Waiting for the caterer to accept. The timeline starts once confirmed." : `This request was ${status}.`}</p>;
  return (
    <ol className="flex" aria-label="Event progress">
      {EVENT_FLOW.map((s, i) => {
        const done = i < at || status === "completed";
        return (
          <li key={s} aria-current={i === at ? "step" : undefined} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && <span aria-hidden className={cn("absolute top-4 right-1/2 h-0.5 w-full", i <= at ? "bg-primary" : "bg-border")} />}
            <span className={cn("relative z-10 grid size-8 place-items-center rounded-full border-2 bg-card text-xs", done && "border-primary bg-primary text-primary-foreground", !done && i === at && "border-gold ring-4 ring-gold/20")}>
              {done ? <Check className="size-4" /> : i + 1}
            </span>
            <span className={cn("mt-2 text-[11px] sm:text-sm", i > at && "text-muted-foreground")}>{titleCase(s)}</span>
          </li>
        );
      })}
    </ol>
  );
}

function PaymentPanel({ booking, isOwner }: { booking: Booking; isOwner: boolean }) {
  const { transactions } = useStore();
  const history = transactions.filter((t) => t.bookingId === booking.id);
  return (
    <Card>
      <CardTitle>Payment information</CardTitle>
      {booking.paymentStatus === "paid" ? (
        <p className="flex gap-2 rounded-xl bg-primary/10 p-3 text-sm text-primary"><CircleCheckBig className="size-5 shrink-0" />Payment of {taka(booking.total)} received.</p>
      ) : booking.paymentStatus === "refunded" ? (
        <p className="rounded-xl bg-muted p-3 text-sm">This payment was refunded.</p>
      ) : canPay(booking) ? (
        <>
          <p className="mb-3 text-sm">The event is completed. {taka(booking.total)} is now due.</p>
          {isOwner ? <Button asChild className="w-full"><Link href={`/payment/${booking.id}`}>Pay Now</Link></Button> : <p className="text-sm text-muted-foreground">Awaiting payment by the customer.</p>}
        </>
      ) : (
        <p className="flex gap-2 rounded-xl bg-muted p-3 text-sm text-muted-foreground"><Lock className="size-5 shrink-0" />{["rejected", "cancelled"].includes(booking.status) ? "No payment is due." : "Payment is locked until the event is marked Completed."}</p>
      )}
      {history.length > 0 && (
        <ul className="mt-4 divide-y text-sm">
          {history.map((t) => <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span>{t.id}<span className="block text-xs text-muted-foreground">{t.method} · {day(t.date)}</span></span><StatusBadge status={t.status} /></li>)}
        </ul>
      )}
    </Card>
  );
}

export function BookingActions({ booking }: { booking: Booking }) {
  const { user, cancelBooking, respond, advanceEvent } = useStore();
  const next = nextStatus(booking.status);
  const isManager = user?.id === booking.managerId;
  return (
    <div className="flex flex-wrap gap-2">
      {user?.id === booking.customerId && canCancel(booking) && (
        <ConfirmDialog destructive title="Cancel this request?" description={`${booking.id} will be cancelled. This cannot be undone.`} confirmLabel="Cancel booking"
          trigger={<Button variant="outline" size="sm">Cancel booking</Button>}
          onConfirm={() => { cancelBooking(booking.id); toast.success("Booking cancelled"); }} />
      )}
      {isManager && canRespond(booking) && (
        <>
          <ConfirmDialog title="Accept this request?" description={`Confirm ${booking.packageName} for ${booking.guests} guests on ${day(booking.eventDate)} at ${taka(booking.total)}.`} confirmLabel="Accept"
            trigger={<Button size="sm">Accept</Button>} onConfirm={() => { respond(booking.id, true); toast.success("Booking accepted"); }} />
          <ConfirmDialog destructive title="Reject this request?" description={`${booking.customerName} will see ${booking.id} as rejected.`} confirmLabel="Reject"
            trigger={<Button size="sm" variant="outline">Reject</Button>} onConfirm={() => { respond(booking.id, false); toast.success("Booking rejected"); }} />
        </>
      )}
      {isManager && next && (
        <ConfirmDialog title={`Move to ${titleCase(next)}?`} description={next === "completed" ? "This unlocks payment for the customer and cannot be undone." : "Event progress only moves forward."} confirmLabel="Update status"
          trigger={<Button size="sm">Mark {titleCase(next)}</Button>} onConfirm={() => { advanceEvent(booking.id); toast.success(`Event is now ${titleCase(next)}`); }} />
      )}
    </div>
  );
}

export function BookingView({ id }: { id: string }) {
  const { bookings, packages, businesses, user, ready } = useStore();
  const router = useRouter();
  const booking = bookings.find((b) => b.id === id);
  if (!ready) return <Skeleton className="h-96" />;
  if (!user) return <EmptyState title="Sign in required" text="Log in to view this booking." action={<Button asChild><Link href={`/login?next=/booking/${id}`}>Sign in</Link></Button>} />;
  if (!booking || !(user.role === "admin" || user.id === booking.customerId || user.id === booking.managerId))
    return <EmptyState title="Booking not found" text="It does not exist or belongs to another account." action={<Button variant="outline" onClick={() => router.back()}>Go back</Button>} />;

  const pkg = packages.find((p) => p.id === booking.packageId);
  const facts: [string, React.ReactNode][] = [
    ["Event type", booking.eventType], ["Event date", day(booking.eventDate)], ["Location", booking.location],
    ["Guest count", booking.guests], ["Customer", booking.customerName], ["Contact", booking.phone],
    ["Caterer", businesses.find((b) => b.managerId === booking.managerId)?.name ?? "—"], ["Requested", day(booking.createdAt)],
  ];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="heading text-2xl sm:text-3xl">Booking {booking.id}</h1><div className="mt-2 flex gap-2"><StatusBadge status={booking.status} /><StatusBadge status={booking.paymentStatus} /></div></div>
        <BookingActions booking={booking} />
      </div>
      {booking.issue && <p className="flex gap-2 rounded-xl border border-danger/40 p-3 text-sm"><TriangleAlert className="size-5 shrink-0 text-danger" />Reported issue: {booking.issue}</p>}
      <Card><Timeline status={booking.status} /></Card>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-5">
          <Card>
            <CardTitle>Event details</CardTitle>
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">{facts.map(([k, v]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-medium break-words">{v}</dd></div>)}</dl>
            <h3 className="mt-5 text-xs text-muted-foreground">Special instructions</h3><p className="text-sm break-words">{booking.instructions || "None"}</p>
          </Card>
          <Card>
            <CardTitle>Package: {booking.packageName}</CardTitle>
            {pkg ? (
              <>
                <p className="mb-4 text-sm text-muted-foreground">{pkg.description}</p>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">{pkg.menu.map((m) => <li key={m.id} className="flex items-center gap-3 text-sm"><span className="relative size-12 shrink-0 overflow-hidden rounded-lg"><SafeImage src={m.image} alt="" sizes="48px" /></span><span>{m.name}<span className="block text-xs text-muted-foreground">{m.category}</span></span></li>)}</ul>
              </>
            ) : <p className="text-sm text-muted-foreground">This package is no longer listed. The booked price below still applies.</p>}
          </Card>
        </div>
        <div className="space-y-5 lg:self-start">
          <Card>
            <CardTitle>Price</CardTitle>
            <div className="flex justify-between text-sm"><span>Price per person</span><span>{taka(booking.pricePerPerson)}</span></div>
            <div className="flex justify-between text-sm"><span>Guests</span><span>× {booking.guests}</span></div>
            <div className="mt-3 flex justify-between border-t pt-3 font-semibold"><span>Total amount</span><span>{taka(booking.total)}</span></div>
          </Card>
          <PaymentPanel booking={booking} isOwner={user.id === booking.customerId} />
        </div>
      </div>
    </div>
  );
}
