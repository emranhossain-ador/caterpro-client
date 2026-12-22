"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { addDays, format } from "date-fns";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Check, CircleCheckBig, Loader2, Users } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { EmptyState, Field } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { EVENT_TYPES } from "@/lib/constants";
import { ApiRequestError, createBooking, getCateringPackageBySlug, type BookingRecord, type CateringPackageDetails } from "@/lib/api";
import { day, taka } from "@/lib/formatters";
import { cn } from "@/lib/utils";

const STEPS = ["Package Review", "Event Information", "Contact Information", "Booking Summary", "Submit Request"];
const makeSchema = (minimumGuests: number, maximumGuests: number, tomorrow: string) => z.object({
  eventType: z.string().trim().min(1, "Choose an event type"),
  eventDate: z.string().min(1, "Choose a date").refine((date) => date >= tomorrow, "Pick a future date"),
  eventTime: z.string().min(1, "Choose an event time"),
  eventLocation: z.string().trim().min(5, "Enter the venue address").max(300, "Keep the address under 300 characters"),
  guestCount: z.coerce.number().int("Whole numbers only").min(minimumGuests, `Minimum ${minimumGuests} guests`).max(maximumGuests, `Maximum ${maximumGuests} guests`),
  contactName: z.string().trim().min(2, "Enter the contact name").max(120, "Keep the name under 120 characters"),
  contactPhone: z.string().trim().min(7, "Enter a contact number").max(40, "Keep the phone number under 40 characters"),
  specialInstructions: z.string().max(500, "Keep instructions under 500 characters"),
});

type Values = {
  eventType: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  guestCount: number;
  contactName: string;
  contactPhone: string;
  specialInstructions: string;
};

function BookingSuccessDialog({ booking, onClose }: { booking: BookingRecord | null; onClose: () => void }) {
  return (
    <Dialog open={!!booking} onOpenChange={(open: boolean) => { if (!open) onClose(); }}>
      {booking && (
        <DialogContent title="Booking request sent" description="Your request is now waiting for the caterer to respond." className="max-w-lg">
          <div className="text-center">
            <CircleCheckBig className="mx-auto size-14 text-primary" />
            <p className="mt-3 text-sm text-muted-foreground">Request reference</p>
            <p className="font-semibold">{booking.bookingNumber}</p>
          </div>
          <dl className="mt-5 grid grid-cols-1 gap-x-5 divide-y rounded-xl border px-4 text-sm sm:grid-cols-2 sm:divide-y-0">
            <div className="py-3"><dt className="text-xs text-muted-foreground">Package</dt><dd className="mt-0.5 font-medium">{booking.packageSnapshot.name}</dd></div>
            <div className="py-3"><dt className="text-xs text-muted-foreground">Status</dt><dd className="mt-0.5 font-medium">Pending manager response</dd></div>
            <div className="border-t py-3"><dt className="text-xs text-muted-foreground">Event</dt><dd className="mt-0.5 font-medium">{booking.eventType} · {day(booking.eventDate)} at {booking.eventTime}</dd></div>
            <div className="border-t py-3"><dt className="text-xs text-muted-foreground">Guests</dt><dd className="mt-0.5 font-medium">{booking.guestCount}</dd></div>
            <div className="border-t py-3 sm:col-span-2"><dt className="text-xs text-muted-foreground">Venue</dt><dd className="mt-0.5 font-medium">{booking.eventLocation}</dd></div>
            <div className="border-t py-3 sm:col-span-2"><dt className="text-xs text-muted-foreground">Contact</dt><dd className="mt-0.5 font-medium">{booking.contactInformation.name} · {booking.contactInformation.phone}</dd></div>
            <div className="border-t py-3 sm:col-span-2"><dt className="text-xs text-muted-foreground">Estimated total (calculated by CaterPro)</dt><dd className="mt-0.5 text-lg font-semibold">{taka(booking.totalAmount)}</dd></div>
          </dl>
          <p className="mt-4 rounded-xl bg-muted p-3 text-xs text-muted-foreground">Your request is not confirmed until the caterer accepts it. No payment is taken now.</p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <DialogClose asChild><Button type="button" variant="outline">Close</Button></DialogClose>
            <Button asChild><Link href="/packages">Browse packages</Link></Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}

function BookingForm({ pkg, user }: { pkg: CateringPackageDetails; user: NonNullable<ReturnType<typeof useStore>["user"]> }) {
  const [step, setStep] = useState(0);
  const [confirmation, setConfirmation] = useState<BookingRecord | null>(null);
  const [formError, setFormError] = useState("");
  const tomorrow = format(addDays(new Date(), 1), "yyyy-MM-dd");
  const schema = makeSchema(pkg.minimumGuests, pkg.maximumGuests, tomorrow);
  const { register, handleSubmit, trigger, control, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema) as never,
    defaultValues: {
      eventType: "",
      eventDate: "",
      eventTime: "",
      eventLocation: "",
      guestCount: pkg.minimumGuests,
      contactName: user.name,
      contactPhone: user.phone ?? "",
      specialInstructions: "",
    },
  });
  const watchedValues = useWatch({ control });
  const values: Values = {
    eventType: watchedValues.eventType ?? "",
    eventDate: watchedValues.eventDate ?? "",
    eventTime: watchedValues.eventTime ?? "",
    eventLocation: watchedValues.eventLocation ?? "",
    guestCount: watchedValues.guestCount ?? pkg.minimumGuests,
    contactName: watchedValues.contactName ?? user.name,
    contactPhone: watchedValues.contactPhone ?? user.phone ?? "",
    specialInstructions: watchedValues.specialInstructions ?? "",
  };
  const guestCount = Number(values.guestCount) || 0;
  const estimatedTotal = pkg.pricePerPerson * guestCount;
  const images = pkg.images?.length ? pkg.images : [""];
  const menuItems = (pkg.menuItems ?? []).filter((item) => typeof item !== "string" && !!item.name);

  async function next() {
    const fields: (keyof Values)[] = step === 1
      ? ["eventType", "eventDate", "eventTime", "eventLocation", "guestCount"]
      : step === 2
        ? ["contactName", "contactPhone", "specialInstructions"]
        : [];
    if (!fields.length || (await trigger(fields))) setStep((current) => current + 1);
  }

  const submit = handleSubmit(async (formValues) => {
    setFormError("");
    try {
      const booking = await createBooking({
        packageId: pkg._id,
        eventType: formValues.eventType,
        eventDate: formValues.eventDate,
        eventTime: formValues.eventTime,
        guestCount: formValues.guestCount,
        eventLocation: formValues.eventLocation,
        contactInformation: {
          name: formValues.contactName,
          phone: formValues.contactPhone,
          email: user.email || undefined,
        },
        specialInstructions: formValues.specialInstructions || undefined,
      });
      setConfirmation(booking);
      toast.success("Booking request sent", { description: `Request ${booking.bookingNumber} is pending manager response.` });
    } catch (error) {
      const message = error instanceof ApiRequestError
        ? error.message
        : "Unable to send your request. Please try again.";
      setFormError(message);
      toast.error("Booking request failed", { description: message });
    }
  });

  const invalid = (name: keyof Values) => ({
    id: name,
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });
  const rows: [string, string][] = [
    ["Event type", values.eventType],
    ["Event date", values.eventDate ? day(values.eventDate) : ""],
    ["Event time", values.eventTime],
    ["Location", values.eventLocation],
    ["Guests", String(guestCount)],
    ["Contact", `${values.contactName} · ${values.contactPhone}`],
    ["Instructions", values.specialInstructions || "None"],
  ];
  const breakdown = (
    <div className="rounded-xl bg-muted p-4 text-sm">
      <div className="flex justify-between gap-3"><span>{taka(pkg.pricePerPerson)} × {guestCount} guests</span><span>{taka(estimatedTotal)}</span></div>
      <div className="mt-2 flex justify-between gap-3 border-t pt-2 text-base font-semibold"><span>Estimated total</span><span>{taka(estimatedTotal)}</span></div>
      <p className="mt-2 text-xs text-muted-foreground">Estimate only. The server calculates and verifies the final total using the package price. No advance payment is taken.</p>
    </div>
  );

  return (
    <>
      <ol className="mb-8 flex items-center gap-2 overflow-x-auto" aria-label="Booking steps">
        {STEPS.map((title, index) => (
          <li key={title} aria-current={index === step ? "step" : undefined} className="flex shrink-0 items-center gap-2 text-sm">
            <span className={cn("grid size-8 place-items-center rounded-full border", index < step && "border-primary bg-primary text-primary-foreground", index === step && "border-gold font-semibold")}>
              {index < step ? <Check className="size-4" /> : index + 1}
            </span>
            <span className={cn(index !== step && "text-muted-foreground max-md:sr-only")}>{title}</span>
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="min-w-0 sm:p-7">
          <form noValidate onSubmit={(event) => {
            event.preventDefault();
            if (step === 4) void submit();
            else void next();
          }}>
            <h2 className="heading mb-5 text-2xl">{STEPS[step]}</h2>
            {formError && <p role="alert" className="mb-4 rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{formError}</p>}

            {step === 0 && (
              <div className="space-y-4">
                <div className="relative aspect-[16/8] overflow-hidden rounded-xl"><SafeImage src={images[0]} alt={pkg.name} /></div>
                <div><p className="eyebrow">{typeof pkg.categoryId === "string" ? "Catering" : pkg.categoryId.name}</p><p className="mt-2 text-muted-foreground">{pkg.description || "A curated catering package for your event."}</p></div>
                {!!menuItems.length && <ul className="flex flex-wrap gap-2 text-sm">{menuItems.map((item) => <li key={item._id} className="rounded-full border px-3 py-1">{item.name}</li>)}</ul>}
              </div>
            )}

            {step === 1 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Event type" htmlFor="eventType" error={errors.eventType?.message}>
                  <NativeSelect {...invalid("eventType")} {...register("eventType")}><option value="">Select…</option>{EVENT_TYPES.map((type) => <option key={type}>{type}</option>)}</NativeSelect>
                </Field>
                <Field label="Event date" htmlFor="eventDate" error={errors.eventDate?.message}>
                  <Input type="date" min={tomorrow} {...invalid("eventDate")} {...register("eventDate")} />
                </Field>
                <Field label="Event time" htmlFor="eventTime" error={errors.eventTime?.message}>
                  <Input type="time" {...invalid("eventTime")} {...register("eventTime")} />
                </Field>
                <Field label="Guest count" htmlFor="guestCount" error={errors.guestCount?.message}>
                  <Input type="number" min={pkg.minimumGuests} max={pkg.maximumGuests} {...invalid("guestCount")} {...register("guestCount")} />
                </Field>
                <Field label="Event location" htmlFor="eventLocation" error={errors.eventLocation?.message} className="sm:col-span-2">
                  <Input placeholder="Venue, road, area" {...invalid("eventLocation")} {...register("eventLocation")} />
                </Field>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Booking as {user.name} ({user.email})</p>
                <Field label="Contact name" htmlFor="contactName" error={errors.contactName?.message}>
                  <Input {...invalid("contactName")} {...register("contactName")} />
                </Field>
                <Field label="Contact number" htmlFor="contactPhone" error={errors.contactPhone?.message}>
                  <Input type="tel" placeholder="01712-345678" {...invalid("contactPhone")} {...register("contactPhone")} />
                </Field>
                <Field label="Special instructions (optional)" htmlFor="specialInstructions" error={errors.specialInstructions?.message}>
                  <Textarea {...invalid("specialInstructions")} {...register("specialInstructions")} />
                </Field>
              </div>
            )}

            {step >= 3 && (
              <div className="space-y-4">
                <dl className="divide-y text-sm">{rows.map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-2"><dt className="text-muted-foreground">{label}</dt><dd className="text-right break-words">{value}</dd></div>)}</dl>
                {breakdown}
                {step === 4 && <p className="text-sm px-2 py-2 bg-amber-500/10 border border-amber-500/40 rounded-xl text-amber-600">Sending this request does not confirm your date. The caterer will accept or reject it.</p>}
              </div>
            )}

            <div className="mt-7 flex justify-between gap-3">
              <Button type="button" variant="outline" disabled={step === 0 || isSubmitting} onClick={() => setStep((current) => current - 1)}>Back</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <><Loader2 className="animate-spin" /> Sending…</> : step === 4 ? "Submit request" : "Continue"}
              </Button>
            </div>
          </form>
        </Card>

        <aside className="lg:self-start">
          <Card>
            <h2 className="mb-1 font-semibold">{pkg.name}</h2>
            <p className="mb-3 flex items-center gap-1.5 text-sm text-muted-foreground"><Users className="size-4" />{pkg.minimumGuests}–{pkg.maximumGuests} guests</p>
            <p className="mb-4 text-sm text-muted-foreground">{taka(pkg.pricePerPerson)} per person</p>
            {breakdown}
          </Card>
        </aside>
      </div>

      <BookingSuccessDialog booking={confirmation} onClose={() => setConfirmation(null)} />
    </>
  );
}

export function BookingWizard({ packageSlug }: { packageSlug: string }) {
  const { user, ready } = useStore();
  const [pkg, setPackage] = useState<CateringPackageDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPackage = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getCateringPackageBySlug(packageSlug);
      setPackage(result);
    } catch (requestError) {
      setPackage(null);
      setError(requestError instanceof ApiRequestError && requestError.status === 404
        ? "This package is not open for booking. It may have been removed or is no longer available."
        : requestError instanceof ApiRequestError
          ? requestError.message
          : "Unable to load this package. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [packageSlug]);

  useEffect(() => {
    void loadPackage();
  }, [loadPackage]);

  if (loading || !ready) return <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]" aria-busy="true"><Skeleton className="h-[34rem]" /><Skeleton className="h-64" /></div>;
  if (!pkg) return <EmptyState title="Package not available" text={error || "This package is not open for booking."} action={<div className="flex flex-wrap justify-center gap-2"><Button type="button" variant="outline" onClick={() => void loadPackage()}>Try again</Button><Button asChild><Link href="/packages">Browse packages</Link></Button></div>} />;
  if (!user) return <EmptyState title="Sign in to book" text={`Log in as a customer to request ${pkg.name}.`} action={<Button asChild><Link href={`/login?next=/packages/${pkg.slug}/book`}>Sign in</Link></Button>} />;
  if (user.role !== "customer") return <EmptyState title="Customer account required" text="Managers and admins cannot place bookings. Sign in with a customer account." action={<Button asChild><Link href="/login">Switch account</Link></Button>} />;

  return <BookingForm key={pkg._id} pkg={pkg} user={user} />;
}
