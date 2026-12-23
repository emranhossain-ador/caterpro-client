"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CircleCheckBig, CircleX, CreditCard, LoaderCircle, Lock, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, StatusBadge } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Skeleton } from "@/components/ui/card";
import { useStore } from "@/hooks/use-store";
import {
  ApiRequestError,
  createCheckoutSession,
  getBookingById,
  getPayment,
  type BookingRecord,
  type PaymentRecord,
} from "@/lib/api";
import { day, taka } from "@/lib/formatters";

export function Checkout({ bookingId }: { bookingId: string }) {
  const { user, ready } = useStore();
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    if (!ready) return;
    if (!user || user.role !== "customer") {
      setLoading(false);
      setBooking(null);
      return;
    }
    setLoading(true);
    getBookingById(bookingId)
      .then((result) => { if (!ignore) setBooking(result); })
      .catch((requestError) => {
        if (ignore) return;
        setBooking(null);
        setError(requestError instanceof ApiRequestError ? requestError.message : "Unable to load this booking.");
      })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [bookingId, ready, user]);

  if (!ready || loading) return <Skeleton className="h-80" />;
  if (!user || user.role !== "customer") {
    return <EmptyState title="Customer sign-in required" text="Sign in as the customer who made this booking to continue to payment." action={<Button asChild><Link href={`/login?next=/payment/${bookingId}`}>Sign in</Link></Button>} />;
  }
  if (!booking) {
    return <EmptyState title="Payment unavailable" text={error || "This booking could not be found."} action={<Button asChild variant="outline"><Link href="/dashboard/customer/bookings">My bookings</Link></Button>} />;
  }
  if (booking.customerId !== user.id) {
    return <EmptyState title="Payment unavailable" text="You can only pay for your own booking." />;
  }

  const canPay = booking.bookingStatus === "COMPLETED" && booking.paymentStatus !== "PAID";
  if (!canPay) {
    return <EmptyState
      title={booking.paymentStatus === "PAID" ? "Already paid" : "Payment is locked"}
      text={booking.paymentStatus === "PAID" ? "This booking has been paid." : "You can pay only after the event is marked Completed. Cancelled and rejected bookings cannot be paid."}
      action={<Button asChild><Link href={`/booking/${booking._id}`}><Lock /> View booking</Link></Button>}
    />;
  }

  const payableBooking = booking;

  async function pay() {
    setCreating(true);
    setError("");
    try {
      const checkout = await createCheckoutSession(payableBooking._id);
      const destination = new URL(checkout.url);
      if (destination.protocol !== "https:" || !(destination.hostname === "checkout.stripe.com" || destination.hostname.endsWith(".stripe.com"))) {
        throw new Error("Stripe returned an invalid Checkout URL");
      }
      window.location.assign(destination.toString());
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Payment could not start. Please try again.";
      setError(message);
      toast.error("Unable to start payment", { description: message });
      setCreating(false);
    }
  }

  if (creating) {
    return <Card className="py-16 text-center" role="status">
      <LoaderCircle className="mx-auto size-12 animate-spin text-primary" />
      <h2 className="heading mt-4 text-2xl">Opening secure Stripe Checkout</h2>
      <p className="text-sm text-muted-foreground">Your full payment is calculated from the saved booking total.</p>
    </Card>;
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      <Card>
        <CardTitle>Payment summary</CardTitle>
        <dl className="space-y-2 text-sm">
          {[["Booking", booking.bookingNumber], ["Package", booking.packageSnapshot.name], ["Event date", day(booking.eventDate)], ["Calculation", `${taka(booking.pricePerPerson)} × ${booking.guestCount}`]].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3"><dt className="text-muted-foreground">{label}</dt><dd className="text-right">{value}</dd></div>
          ))}
          <div className="flex justify-between border-t pt-3 text-lg font-semibold"><dt>Full amount due</dt><dd>{taka(booking.totalAmount)}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">Payment is enabled only after event completion. No partial payments are accepted.</p>
      </Card>
      <Card>
        <CardTitle>Secure online payment</CardTitle>
        <p className="text-sm text-muted-foreground">Pay the full amount by card on Stripe’s secure Checkout page. CaterPro never receives or stores your card number or security code.</p>
        {error && <p role="alert" className="mt-3 rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}
        <Button className="mt-5 w-full" size="lg" onClick={() => void pay()}>
          <CreditCard /> Pay Now · {taka(booking.totalAmount)}
        </Button>
        <Button asChild variant="ghost" className="mt-2 w-full"><Link href={`/booking/${booking._id}`}>Back to booking</Link></Button>
      </Card>
    </div>
  );
}

/** A redirect is not proof of payment; status and receipt data come from the API/webhook record. */
export function PaymentResult({ txnId: paymentId }: { txnId: string }) {
  const { user, ready } = useStore();
  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [autoPollAttempts, setAutoPollAttempts] = useState(0);

  const refresh = useCallback(async (background = false) => {
    if (!background) setRefreshing(true);
    setError("");
    try {
      const latest = await getPayment(paymentId);
      setPayment(latest);
      setAutoPollAttempts((count) => latest.status === "PENDING" ? count + 1 : 0);
    } catch (requestError) {
      setError(requestError instanceof ApiRequestError ? requestError.message : "Unable to verify payment status.");
      setAutoPollAttempts((count) => count + 1);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [paymentId]);

  useEffect(() => {
    if (!ready) return;
    if (user?.role === "customer") void refresh();
    else {
      setPayment(null);
      setLoading(false);
    }
  }, [paymentId, ready, refresh, user?.id, user?.role]);

  useEffect(() => {
    if (
      !ready
      || user?.role !== "customer"
      || loading
      || refreshing
      || payment?.status !== "PENDING"
      || autoPollAttempts >= 40
    ) return;

    const timer = window.setTimeout(() => { void refresh(true); }, 3_000);
    return () => window.clearTimeout(timer);
  }, [autoPollAttempts, loading, payment?.status, ready, refresh, refreshing, user?.role]);

  if (!ready || loading) return <Skeleton className="h-80" />;
  if (!user || user.role !== "customer") {
    return <EmptyState title="Sign in required" text="Sign in as the booking customer to view payment status." action={<Button asChild><Link href="/login">Sign in</Link></Button>} />;
  }
  if (!payment) {
    return <EmptyState title="Payment not found" text={error || "This payment does not belong to your account."} action={<Button variant="outline" onClick={() => void refresh()}><RefreshCw /> Check again</Button>} />;
  }

  const paid = payment.status === "PAID";
  const failed = payment.status === "FAILED";
  return (
    <Card className="py-10 text-center animate-[pop_.3s_ease]">
      {paid ? <CircleCheckBig className="mx-auto size-14 text-primary" /> : failed ? <CircleX className="mx-auto size-14 text-danger" /> : <LoaderCircle className="mx-auto size-14 animate-spin text-gold-ink" />}
      <h1 className="heading mt-4 text-3xl">{paid ? "Payment successful" : failed ? "Payment not completed" : "Payment confirmation pending"}</h1>
      <p className="mt-2 text-muted-foreground">{paid
        ? "Stripe confirmed your full booking payment."
        : failed
          ? "Your booking remains unpaid. You can try Checkout again."
          : autoPollAttempts >= 40
            ? "Stripe has not confirmed this payment yet. Check the Stripe webhook configuration, or refresh again later. Your booking remains unpaid until Stripe confirms payment."
            : "We are checking Stripe for its signed payment confirmation. This page never marks a payment successful by itself."}</p>
      {error && <p role="status" className="mx-auto mt-3 max-w-md text-xs text-amber-700">{error}</p>}
      <dl className="mx-auto mt-6 max-w-sm space-y-2 text-sm">
        {[["Transaction ID", payment.stripePaymentIntentId ?? "Available when payment completes"], ["Booking", payment.bookingNumber], ["Amount", taka(payment.amount)], ["Payment date", payment.paidAt ? day(payment.paidAt) : "—"]].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3"><dt className="text-muted-foreground">{label}</dt><dd className="break-all text-right">{value}</dd></div>
        ))}
        <div className="flex justify-between"><dt className="text-muted-foreground">Status</dt><dd><StatusBadge status={payment.status.toLowerCase()} /></dd></div>
      </dl>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        {!paid && !failed && <Button variant="outline" disabled={refreshing} onClick={() => void refresh()}><RefreshCw className={refreshing ? "animate-spin" : ""} /> {refreshing ? "Checking…" : "Refresh payment status"}</Button>}
        {failed && <Button asChild><Link href={`/payment/${payment.bookingId}`}>Try Checkout again</Link></Button>}
        <Button asChild variant="outline"><Link href={`/booking/${payment.bookingId}`}>View booking</Link></Button>
      </div>
    </Card>
  );
}
