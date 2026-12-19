"use client";

import Link from "next/link";
import { useState } from "react";
import { addDays, format } from "date-fns";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Check, CircleCheckBig } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { EmptyState, Field } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { EVENT_TYPES } from "@/lib/constants";
import { day, taka } from "@/lib/formatters";
import { delay } from "@/lib/mock-api";
import { cn } from "@/lib/utils";
import { bookingTotal, buildBooking } from "@/services/booking.service";
import { isPublic } from "@/services/package.service";
import type { CateringPackage, User } from "@/types";

const STEPS = ["Package Review", "Event Information", "Contact Information", "Booking Summary", "Submit Request"];
const makeSchema = (min: number, tomorrow: string) => z.object({
  eventType: z.string().min(1, "Choose an event type"),
  eventDate: z.string().min(1, "Choose a date").refine((d) => d >= tomorrow, "Pick a future date"),
  location: z.string().trim().min(5, "Enter the venue address"),
  guests: z.coerce.number().int("Whole numbers only").min(min, `Minimum ${min} guests`).max(5000, "Maximum 5000 guests"),
  phone: z.string().regex(/^(\+?88)?01\d{3}-?\d{6}$/, "Enter a Bangladeshi mobile number, e.g. 01712-345678"),
  instructions: z.string().max(500, "Keep it under 500 characters"),
});
type Values = { eventType: string; eventDate: string; location: string; guests: number; phone: string; instructions: string };

function Wizard({ pkg, user }: { pkg: CateringPackage; user: User }) {
  const { createBooking } = useStore();
  const [step, setStep] = useState(0);
  const [doneId, setDoneId] = useState("");
  const tomorrow = format(addDays(new Date(), 1), "yyyy-MM-dd");
  const { register, handleSubmit, trigger, watch, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(makeSchema(pkg.minGuests, tomorrow)) as never,
    defaultValues: { eventType: "", eventDate: "", location: "", guests: pkg.minGuests, phone: user.phone, instructions: "" },
  });
  const v = watch();
  const guests = Number(v.guests) || 0;
  const total = bookingTotal(pkg.price, guests);

  async function next() {
    const fields: (keyof Values)[] = step === 1 ? ["eventType", "eventDate", "location", "guests"] : step === 2 ? ["phone", "instructions"] : [];
    if (!fields.length || (await trigger(fields))) setStep((s) => s + 1);
  }
  const submit = handleSubmit(async (values) => {
    await delay(900);
    const booking = buildBooking(pkg, user, values);
    createBooking(booking);
    setDoneId(booking.id);
    toast.success("Booking request sent");
  });

  if (doneId)
    return (
      <Card className="mx-auto max-w-lg py-12 text-center animate-[pop_.3s_ease]">
        <CircleCheckBig className="mx-auto size-14 text-primary" />
        <h2 className="heading mt-4 text-2xl">Request submitted</h2>
        <p className="mt-2 text-muted-foreground">Booking {doneId} is Pending until the caterer responds. Nothing is charged now.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild><Link href={`/dashboard/customer/bookings/${doneId}`}>Track this booking</Link></Button>
          <Button asChild variant="outline"><Link href="/packages">Browse more</Link></Button>
        </div>
      </Card>
    );

  const invalid = (k: keyof Values) => ({ id: k, "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-error` : undefined });
  const rows: [string, string][] = [["Event type", v.eventType], ["Event date", v.eventDate ? day(v.eventDate) : ""], ["Location", v.location], ["Guests", String(guests)], ["Contact", v.phone], ["Instructions", v.instructions || "None"]];
  const breakdown = (
    <div className="rounded-xl bg-muted p-4 text-sm">
      <div className="flex justify-between"><span>{taka(pkg.price)} × {guests} guests</span><span>{taka(total)}</span></div>
      <div className="mt-2 flex justify-between border-t pt-2 text-base font-semibold"><span>Estimated total</span><span>{taka(total)}</span></div>
      <p className="mt-2 text-xs text-muted-foreground">Display estimate. The server will calculate and verify the final amount. No advance or partial payment.</p>
    </div>
  );

  return (
    <>
      <ol className="mb-8 flex items-center gap-2 overflow-x-auto" aria-label="Booking steps">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className="flex shrink-0 items-center gap-2 text-sm">
            <span className={cn("grid size-8 place-items-center rounded-full border", i < step && "border-primary bg-primary text-primary-foreground", i === step && "border-gold font-semibold")}>{i < step ? <Check className="size-4" /> : i + 1}</span>
            <span className={cn(i !== step && "text-muted-foreground max-md:sr-only")}>{s}</span>
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="min-w-0 sm:p-7">
          <form noValidate onSubmit={(e) => { e.preventDefault(); if (step === 4) submit(); else next(); }}>
            <h2 className="heading mb-5 text-2xl">{STEPS[step]}</h2>
            {step === 0 && (
              <div className="space-y-4">
                <div className="relative aspect-[16/8] overflow-hidden rounded-xl"><SafeImage src={pkg.image} alt={pkg.name} /></div>
                <p className="text-muted-foreground">{pkg.description}</p>
                <ul className="flex flex-wrap gap-2 text-sm">{pkg.menu.map((m) => <li key={m.id} className="rounded-full border px-3 py-1">{m.name}</li>)}</ul>
              </div>
            )}
            {step === 1 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Event type" htmlFor="eventType" error={errors.eventType?.message}>
                  <NativeSelect {...invalid("eventType")} {...register("eventType")}><option value="">Select…</option>{EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}</NativeSelect>
                </Field>
                <Field label="Event date" htmlFor="eventDate" error={errors.eventDate?.message}><Input type="date" min={tomorrow} {...invalid("eventDate")} {...register("eventDate")} /></Field>
                <Field label="Event location" htmlFor="location" error={errors.location?.message} className="sm:col-span-2"><Input placeholder="Venue, road, area" {...invalid("location")} {...register("location")} /></Field>
                <Field label="Guest count" htmlFor="guests" error={errors.guests?.message}><Input type="number" min={pkg.minGuests} {...invalid("guests")} {...register("guests")} /></Field>
              </div>
            )}
            {step === 2 && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Booking as {user.name} ({user.email})</p>
                <Field label="Contact number" htmlFor="phone" error={errors.phone?.message}><Input type="tel" {...invalid("phone")} {...register("phone")} /></Field>
                <Field label="Special instructions (optional)" htmlFor="instructions" error={errors.instructions?.message}><Textarea {...invalid("instructions")} {...register("instructions")} /></Field>
              </div>
            )}
            {step >= 3 && (
              <div className="space-y-4">
                <dl className="divide-y text-sm">{rows.map(([k, val]) => <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-muted-foreground">{k}</dt><dd className="text-right break-words">{val}</dd></div>)}</dl>
                {breakdown}
                {step === 4 && <p className="text-sm">Sending this request does not confirm your date. The caterer will accept or reject it.</p>}
              </div>
            )}
            <div className="mt-7 flex justify-between gap-3">
              <Button variant="outline" disabled={step === 0 || isSubmitting} onClick={() => setStep((s) => s - 1)}>Back</Button>
              <Button type="submit" disabled={isSubmitting}>{step === 4 ? (isSubmitting ? "Submitting…" : "Submit request") : "Continue"}</Button>
            </div>
          </form>
        </Card>
        <aside className="lg:self-start"><Card><h2 className="mb-1 font-semibold">{pkg.name}</h2><p className="mb-4 text-sm text-muted-foreground">Minimum {pkg.minGuests} guests</p>{breakdown}</Card></aside>
      </div>
    </>
  );
}

export function BookingWizard({ packageId }: { packageId: string }) {
  const { packages, user, ready } = useStore();
  const pkg = packages.find((p) => p.id === packageId);
  if (!ready) return <Skeleton className="h-96" />;
  if (!pkg || !isPublic(pkg)) return <EmptyState title="Package not available" text="This package is not open for booking." action={<Button asChild><Link href="/packages">Browse packages</Link></Button>} />;
  if (!user) return <EmptyState title="Sign in to book" text={`Log in as a customer to request ${pkg.name}.`} action={<Button asChild><Link href={`/login?next=/packages/${pkg.id}/book`}>Sign in</Link></Button>} />;
  if (user.role !== "customer") return <EmptyState title="Customer account required" text="Managers and admins cannot place bookings. Sign in with a customer account." action={<Button asChild><Link href="/login">Switch account</Link></Button>} />;
  return <Wizard pkg={pkg} user={user} />;
}
