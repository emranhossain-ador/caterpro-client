"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CircleCheckBig, CircleX, LoaderCircle, Lock } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, StatusBadge } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Skeleton } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { day, taka } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { canPay } from "@/services/booking.service";
import { simulatePayment, type DemoOutcome } from "@/services/payment.service";
import type { PaymentMethod } from "@/types";

export function Checkout({ bookingId }: { bookingId: string }) {
  const { bookings, user, ready, recordPayment } = useStore();
  const router = useRouter();
  const [method, setMethod] = useState<PaymentMethod>("SSLCommerz");
  const [outcome, setOutcome] = useState<DemoOutcome>("successful");
  const [processing, setProcessing] = useState(false);
  const booking = bookings.find((b) => b.id === bookingId);

  if (!ready) return <Skeleton className="h-80" />;
  if (!booking || user?.id !== booking.customerId)
    return <EmptyState title="Payment unavailable" text="Sign in as the customer who made this booking." action={<Button asChild><Link href="/login">Sign in</Link></Button>} />;
  if (!canPay(booking) && !processing)
    return <EmptyState title={booking.paymentStatus === "paid" ? "Already paid" : "Payment is locked"}
      text={booking.paymentStatus === "paid" ? "This booking has been paid." : "You can pay only after the event is marked Completed."}
      action={<Button asChild><Link href={`/booking/${booking.id}`}><Lock /> View booking</Link></Button>} />;

  async function pay() {
    setProcessing(true);
    try {
      const txn = await simulatePayment(booking!, method, outcome);
      recordPayment(txn);
      router.push(`/payment/result/${txn.id}`);
    } catch (e) {
      setProcessing(false);
      toast.error(e instanceof Error ? e.message : "Payment could not start");
    }
  }

  if (processing)
    return <Card className="py-16 text-center" role="status"><LoaderCircle className="mx-auto size-12 animate-spin text-primary" /><h2 className="heading mt-4 text-2xl">Processing with {method}</h2><p className="text-sm text-muted-foreground">Demo only. No gateway is contacted.</p></Card>;

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      <Card>
        <CardTitle>Payment summary</CardTitle>
        <dl className="space-y-2 text-sm">
          {[["Booking", booking.id], ["Package", booking.packageName], ["Event date", day(booking.eventDate)], ["Calculation", `${taka(booking.pricePerPerson)} × ${booking.guests}`]].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3"><dt className="text-muted-foreground">{k}</dt><dd className="text-right">{v}</dd></div>
          ))}
          <div className="flex justify-between border-t pt-3 text-lg font-semibold"><dt>Amount due</dt><dd>{taka(booking.total)}</dd></div>
        </dl>
      </Card>
      <Card>
        <fieldset>
          <legend className="mb-3 font-semibold">Payment method</legend>
          {(["SSLCommerz", "Stripe"] as PaymentMethod[]).map((m) => (
            <label key={m} className={cn("mb-2 flex cursor-pointer items-center gap-3 rounded-xl border p-3", method === m && "border-primary bg-primary/5")}>
              <input type="radio" name="method" checked={method === m} onChange={() => setMethod(m)} className="accent-[#145c45]" />
              <span><span className="block text-sm font-medium">{m}</span><span className="text-xs text-muted-foreground">{m === "Stripe" ? "International cards" : "bKash, Nagad, cards and banking"} (placeholder)</span></span>
            </label>
          ))}
        </fieldset>
        <label className="mt-4 block rounded-xl border border-dashed border-gold p-3 text-xs">
          <span className="mb-1.5 block font-semibold">Demo control: choose the simulated result</span>
          <NativeSelect value={outcome} onChange={(e) => setOutcome(e.target.value as DemoOutcome)}><option value="successful">Simulate success</option><option value="failed">Simulate failure</option></NativeSelect>
        </label>
        <Button className="mt-4 w-full" size="lg" onClick={pay}>Run demo payment of {taka(booking.total)}</Button>
      </Card>
    </div>
  );
}

/** The result comes from the recorded transaction, never from the URL alone. */
export function PaymentResult({ txnId }: { txnId: string }) {
  const { transactions, bookings, user, ready } = useStore();
  if (!ready) return <Skeleton className="h-80" />;
  const t = transactions.find((x) => x.id === txnId);
  const owner = bookings.find((b) => b.id === t?.bookingId)?.customerId;
  if (!t || !user || owner !== user.id) return <EmptyState title="Transaction not found" text="There is no verified payment result for this link." action={<Button asChild><Link href="/">Home</Link></Button>} />;
  const ok = t.status === "successful";
  return (
    <Card className="py-10 text-center animate-[pop_.3s_ease]">
      {ok ? <CircleCheckBig className="mx-auto size-14 text-primary" /> : <CircleX className="mx-auto size-14 text-danger" />}
      <h1 className="heading mt-4 text-3xl">{ok ? "Demo payment successful" : "Payment not completed"}</h1>
      <p className="mt-2 text-muted-foreground">{ok ? "Simulated result. No money was charged." : "Your booking remains unpaid. You can try again."}</p>
      <dl className="mx-auto mt-6 max-w-xs space-y-2 text-sm">
        {[["Transaction ID", t.id], ["Booking", t.bookingId], ["Amount", taka(t.amount)], ["Method", t.method], ["Date", day(t.date)]].map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>)}
        <div className="flex justify-between"><dt className="text-muted-foreground">Status</dt><dd><StatusBadge status={t.status} /></dd></div>
      </dl>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        {!ok && <Button asChild><Link href={`/payment/${t.bookingId}`}>Try again</Link></Button>}
        <Button asChild variant="outline"><Link href={`/dashboard/customer/bookings/${t.bookingId}`}>View booking</Link></Button>
        <Button asChild variant="ghost"><Link href="/dashboard/customer/payments">Payment history</Link></Button>
      </div>
    </Card>
  );
}
