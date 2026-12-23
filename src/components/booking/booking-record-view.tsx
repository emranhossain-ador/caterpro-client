"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, CircleCheckBig, Clock3, CreditCard, Download, Flag, MapPin, RefreshCw, ShieldAlert, Users } from "lucide-react";
import { EmptyState, StatusBadge } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Skeleton } from "@/components/ui/card";
import { useStore } from "@/hooks/use-store";
import { ApiRequestError, getBookingById, type BookingRecord } from "@/lib/api";
import { day, taka, timeRange, titleCase } from "@/lib/formatters";
import type { Booking, Role } from "@/types";
import { Timeline } from "./booking-view";

const MENU_CATEGORY_LABELS: Record<string, string> = {
  APPETIZER: "Appetizer",
  MAIN_COURSE: "Main Course",
  DESSERT: "Dessert",
  BEVERAGE: "Beverage",
};

const BOOKINGS_HOME: Record<Role, string> = {
  customer: "/dashboard/customer/bookings",
  manager: "/dashboard/manager/bookings",
  admin: "/dashboard/admin/bookings",
};

function menuCategoryLabel(category: string) {
  return MENU_CATEGORY_LABELS[category] ?? titleCase(category.toLowerCase());
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  "\"": "&quot;",
  "'": "&#39;",
}[character] ?? character));

function downloadInvoice(booking: BookingRecord) {
  if (!booking.paymentTransactionId || !booking.paidAt) return;
  const rows: [string, string][] = [
    ["Booking", booking.bookingNumber],
    ["Package", booking.packageSnapshot.name],
    ["Customer", booking.contactInformation.name],
    ["Event date", day(booking.eventDate)],
    ["Transaction ID", booking.paymentTransactionId],
    ["Payment date", day(booking.paidAt)],
    ["Amount paid", taka(booking.totalAmount)],
  ];
  const tableRows = rows.map(([label, value]) => `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`).join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${escapeHtml(booking.bookingNumber)}</title><style>body{font:16px Arial,sans-serif;max-width:720px;margin:48px auto;color:#18372d}h1{color:#145c45}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{text-align:left;padding:14px;border-bottom:1px solid #ddd}th{width:35%;color:#52635d}.total{font-size:20px;font-weight:bold;margin-top:24px}@media print{body{margin:0 auto}}</style></head><body><h1>CaterPro · Payment invoice</h1><p>Payment received in full</p><table>${tableRows}</table><p class="total">Total paid: ${escapeHtml(taka(booking.totalAmount))}</p><p>Thank you for choosing CaterPro.</p></body></html>`;
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `invoice-${booking.bookingNumber}.html`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function IssueBadge({ booking }: { booking: BookingRecord }) {
  const issue = booking.reportedIssue;
  if (!issue) return null;
  const className = issue.status === "OPEN"
    ? "border-danger/30 bg-danger/10 text-danger"
    : issue.status === "RESOLVED"
      ? "border-primary/25 bg-primary/10 text-primary"
      : "border bg-muted text-muted-foreground";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${className}`}>Issue {titleCase(issue.status.toLowerCase())}</span>;
}

function FraudBadge({ booking }: { booking: BookingRecord }) {
  if (!booking.isFlaggedFraudulent) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-danger/30 bg-danger/10 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-danger">
      <Flag className="size-3" /> Fraud flagged
    </span>
  );
}

export function BookingRecordView({ id }: { id: string }) {
  const router = useRouter();
  const { user } = useStore();
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiRequestError | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setBooking(await getBookingById(id));
    } catch (requestError) {
      setBooking(null);
      setError(requestError instanceof ApiRequestError
        ? requestError
        : new ApiRequestError(0, "Unable to reach the API. Please try again."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (!booking) {
    const signedOut = error?.status === 401;
    const missing = error?.status === 404 || error?.status === 403 || error?.status === 400;
    return (
      <EmptyState
        title={signedOut ? "Sign in required" : missing ? "Booking not found" : "Could not load booking"}
        text={signedOut
          ? "Log in to view this booking."
          : missing
            ? "It does not exist or belongs to another account."
            : error?.message ?? "Unable to load this booking. Please try again."}
        action={
          signedOut ? (
            <Button asChild><Link href={`/login?next=/booking/${id}`}>Sign in</Link></Button>
          ) : missing ? (
            <Button variant="outline" onClick={() => router.back()}>Go back</Button>
          ) : (
            <Button variant="outline" onClick={() => void load()}><RefreshCw /> Try again</Button>
          )
        }
      />
    );
  }

  const snapshot = booking.packageSnapshot;
  const menuItems = snapshot.menuItems ?? [];
  const facts: [string, React.ReactNode][] = [
    ["Event type", booking.eventType],
    ["Date and time", `${day(booking.eventDate)} · ${timeRange(booking.eventTime, booking.eventEndTime)}`],
    ["Venue", booking.eventLocation],
    ["Guest count", booking.guestCount],
    ["Customer", booking.contactInformation.name],
    ["Contact", `${booking.contactInformation.phone}${booking.contactInformation.email ? ` · ${booking.contactInformation.email}` : ""}`],
    ["Reference", booking.bookingNumber],
    ["Requested", booking.createdAt ? day(booking.createdAt) : "—"],
  ];
  const home = user?.role ? BOOKINGS_HOME[user.role] : "/";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">{snapshot.categoryName ?? "Catering package"}</p>
          <h1 className="heading mt-1 text-2xl sm:text-3xl">Booking {booking.bookingNumber}</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <StatusBadge status={booking.bookingStatus.toLowerCase()} />
            <StatusBadge status={booking.paymentStatus.toLowerCase()} />
            <IssueBadge booking={booking} />
            <FraudBadge booking={booking} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm"><Link href={home}><ArrowLeft /> Back to bookings</Link></Button>
        </div>
      </div>

      <Card><Timeline status={booking.bookingStatus.toLowerCase() as Booking["status"]} /></Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-5">
          <Card>
            <CardTitle>Booking details</CardTitle>
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              {facts.map(([k, v]) => (
                <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-medium break-words">{v}</dd></div>
              ))}
            </dl>
            <h3 className="mt-5 text-xs text-muted-foreground">Special instructions</h3>
            <p className="text-sm break-words">{booking.specialInstructions || "None"}</p>
          </Card>

          <Card>
            <CardTitle>Package details</CardTitle>
            <div className="relative aspect-[16/7] overflow-hidden rounded-xl">
              <SafeImage src={snapshot.images?.[0] ?? ""} alt={snapshot.name} sizes="(max-width: 1024px) 100vw, 60vw" />
            </div>
            <div className="mt-4">
              <h3 className="heading text-xl">{snapshot.name}</h3>
              {snapshot.description && <p className="mt-2 text-sm text-muted-foreground">{snapshot.description}</p>}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div><dt className="text-xs text-muted-foreground">Price per person</dt><dd className="font-medium">{taka(snapshot.pricePerPerson)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Guest range</dt><dd className="font-medium">{snapshot.minimumGuests ?? "—"}{snapshot.maximumGuests ? ` – ${snapshot.maximumGuests}` : ""}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Preparation</dt><dd className="font-medium">{snapshot.estimatedPreparationTime ? `${snapshot.estimatedPreparationTime} hrs` : "—"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Menu items</dt><dd className="font-medium">{menuItems.length}</dd></div>
            </dl>
            <h3 className="mt-5 text-xs text-muted-foreground">Included menu</h3>
            {menuItems.length ? (
              <ul className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {menuItems.map((item, index) => (
                  <li key={`${item.name}-${index}`} className="flex items-center gap-3 text-sm">
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                      <SafeImage src={item.image ?? ""} alt="" sizes="48px" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{item.name}</span>
                      <span className="block text-xs text-muted-foreground">{menuCategoryLabel(item.category)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-sm text-muted-foreground">No menu items were saved in this booking snapshot.</p>}
          </Card>

          {booking.reportedIssue && (
            <Card className="border-danger/40">
              <CardTitle className="flex items-center gap-2"><ShieldAlert className="size-4 text-danger" /> Reported issue</CardTitle>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm">{booking.reportedIssue.description}</p>
                <IssueBadge booking={booking} />
              </div>
              <p className="text-xs text-muted-foreground">Reported {day(booking.reportedIssue.reportedAt)} by {booking.reportedIssue.reportedBy}</p>
              {booking.reportedIssue.handlingNote && <p className="mt-2 text-sm text-muted-foreground">Handling note: {booking.reportedIssue.handlingNote}</p>}
            </Card>
          )}
        </div>

        <div className="space-y-5 lg:self-start">
          <Card>
            <CardTitle>Price</CardTitle>
            <div className="flex justify-between text-sm"><span>Price per person</span><span>{taka(booking.pricePerPerson)}</span></div>
            <div className="flex justify-between text-sm"><span>Guests</span><span>× {booking.guestCount}</span></div>
            <div className="mt-3 flex justify-between border-t pt-3 font-semibold"><span>Total amount</span><span>{taka(booking.totalAmount)}</span></div>
            <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3 text-sm"><span className="text-muted-foreground">Payment status</span><StatusBadge status={booking.paymentStatus.toLowerCase()} /></div>
            {user?.role === "customer" && user.id === booking.customerId && booking.bookingStatus === "COMPLETED" && booking.paymentStatus !== "PAID" && (
              <Button asChild className="mt-4 w-full"><Link href={`/payment/${booking._id}`}><CreditCard /> Pay Now</Link></Button>
            )}
            {user?.role === "customer" && user.id === booking.customerId && booking.paymentStatus === "PAID" && (
              <div className="mt-4 space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-3">
                <p className="flex items-center gap-2 font-semibold text-primary"><CircleCheckBig className="size-5" /> Payment Successful</p>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Transaction ID</dt><dd className="break-all text-right">{booking.paymentTransactionId ?? "—"}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Payment date</dt><dd>{booking.paidAt ? day(booking.paidAt) : "—"}</dd></div>
                </dl>
                <Button type="button" variant="outline" className="w-full" disabled={!booking.paymentTransactionId || !booking.paidAt} onClick={() => downloadInvoice(booking)}><Download /> Download Invoice</Button>
              </div>
            )}
          </Card>

          <Card>
            <CardTitle>Request history</CardTitle>
            {booking.statusHistory?.length ? (
              <ol className="space-y-2.5">
                {booking.statusHistory.map((item, index) => (
                  <li key={`${item.status}-${item.changedAt}-${index}`} className="flex items-start justify-between gap-3 text-sm">
                    <span className="font-medium">{titleCase(item.status.toLowerCase())}{item.note ? <span className="ml-2 font-normal text-muted-foreground">{item.note}</span> : null}</span>
                    <time className="shrink-0 text-xs text-muted-foreground">{day(item.changedAt)}</time>
                  </li>
                ))}
              </ol>
            ) : <p className="text-sm text-muted-foreground">No status changes recorded yet.</p>}
          </Card>

          {user?.role === "admin" && (booking.isFlaggedFraudulent || booking.adminNote) && (
            <Card className="border-danger/40">
              <CardTitle className="flex items-center gap-2"><Flag className="size-4 text-danger" /> Admin fraud review</CardTitle>
              {booking.isFlaggedFraudulent && <p className="text-sm"><strong>Reason:</strong> {booking.fraudReason || "No reason recorded."}</p>}
              {booking.fraudMarkedAt && <p className="mt-1 text-xs text-muted-foreground">Flagged {day(booking.fraudMarkedAt)}</p>}
              {booking.adminNote && <p className="mt-2 text-sm text-muted-foreground">Admin note: {booking.adminNote}</p>}
            </Card>
          )}

          <Card>
            <CardTitle>Event at a glance</CardTitle>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="size-4 shrink-0 text-gold-ink" />{booking.eventType} · {day(booking.eventDate)}</li>
              <li className="flex items-center gap-2 text-muted-foreground"><Clock3 className="size-4 shrink-0 text-gold-ink" />{timeRange(booking.eventTime, booking.eventEndTime)}</li>
              <li className="flex items-center gap-2 text-muted-foreground"><Users className="size-4 shrink-0 text-gold-ink" />{booking.guestCount} guests</li>
              <li className="flex min-w-0 items-center gap-2 text-muted-foreground"><MapPin className="size-4 shrink-0 text-gold-ink" /><span className="min-w-0 break-words">{booking.eventLocation}</span></li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
