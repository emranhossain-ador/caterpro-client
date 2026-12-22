"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock3, Lock, Mail, MapPin, Phone, RefreshCw, Users } from "lucide-react";
import { toast } from "sonner";
import { Timeline } from "@/components/booking/booking-view";
import { EmptyState, PageHeader, Pagination, SearchInput, StatusBadge } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { Tabs } from "@/components/ui/controls";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ApiRequestError, getBookingsForCurrentUser, updateBookingStatus, type BookingRecord, type BookingStatus } from "@/lib/api";
import { day, taka, timeRange, titleCase } from "@/lib/formatters";
import type { Booking } from "@/types";
import { paginate } from "./tables";

type EventGroup = "upcoming" | "ongoing" | "completed";
type EventAction = { booking: BookingRecord; status: BookingStatus };

/** Confirmed event flow: the manager accepted the request and works through preparation → in progress → completed. */
const EVENT_STATUSES: BookingStatus[] = ["CONFIRMED", "PREPARATION", "IN_PROGRESS", "COMPLETED"];

const groupOf = (status: BookingStatus): EventGroup =>
  status === "COMPLETED" ? "completed" : status === "CONFIRMED" ? "upcoming" : "ongoing";

function nextEventStatus(status: BookingStatus): BookingStatus | null {
  if (status === "CONFIRMED") return "PREPARATION";
  if (status === "PREPARATION") return "IN_PROGRESS";
  if (status === "IN_PROGRESS") return "COMPLETED";
  return null;
}

export function ManagerEventsView() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<EventGroup>("upcoming");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [action, setAction] = useState<EventAction | null>(null);

  const loadBookings = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const records = await getBookingsForCurrentUser();
      setBookings(records.filter((booking) => EVENT_STATUSES.includes(booking.bookingStatus)));
    } catch (requestError) {
      setError(requestError instanceof ApiRequestError ? requestError.message : "Unable to load events. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const matched = useMemo(() => {
    const term = search.trim().toLowerCase();
    return bookings.filter((booking) =>
      !term || `${booking.bookingNumber} ${booking.contactInformation.name} ${booking.packageSnapshot.name} ${booking.eventType} ${booking.eventLocation}`.toLowerCase().includes(term),
    );
  }, [bookings, search]);

  const grouped = useMemo(() => {
    const byDateAsc = (a: BookingRecord, b: BookingRecord) => a.eventDate.localeCompare(b.eventDate);
    return {
      upcoming: matched.filter((b) => groupOf(b.bookingStatus) === "upcoming").sort(byDateAsc),
      ongoing: matched.filter((b) => groupOf(b.bookingStatus) === "ongoing").sort(byDateAsc),
      completed: matched.filter((b) => groupOf(b.bookingStatus) === "completed").sort((a, b) => b.eventDate.localeCompare(a.eventDate)),
    };
  }, [matched]);

  const tabs = [
    { value: "upcoming", label: `Upcoming (${grouped.upcoming.length})` },
    { value: "ongoing", label: `Ongoing (${grouped.ongoing.length})` },
    { value: "completed", label: `Completed (${grouped.completed.length})` },
  ];
  const pageView = paginate(grouped[tab], page, 6);
  const emptyCopy: Record<EventGroup, { title: string; text: string }> = {
    upcoming: { title: "No upcoming events", text: "Bookings you have accepted appear here until their event date." },
    ongoing: { title: "No events in progress", text: "Events move here once preparation begins." },
    completed: { title: "No completed events yet", text: "Finished events are archived here once you mark them completed." },
  };

  async function confirmAction() {
    if (!action) return;
    setBusyId(action.booking._id);
    try {
      const updated = await updateBookingStatus(action.booking._id, action.status);
      setBookings((current) => current.map((booking) => (booking._id === updated._id ? updated : booking)));
      toast.success(
        action.status === "COMPLETED"
          ? "Event completed — the customer can now pay in full"
          : `Event moved to ${titleCase(action.status.toLowerCase())}`,
        { description: updated.bookingNumber },
      );
      setAction(null);
    } catch (requestError) {
      toast.error("Could not update event status", {
        description: requestError instanceof ApiRequestError ? requestError.message : "Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manage events"
        description="Confirmed bookings from acceptance to completion. Move each event forward through Preparation and In Progress to Completed — payment status is set only by the payment system after verification, never by hand."
        action={<Button type="button" variant="outline" onClick={() => void loadBookings(true)} disabled={loading || refreshing}><RefreshCw className={refreshing ? "animate-spin" : ""} /> Refresh</Button>}
      />

      <Card className="min-w-0">
        <div className="mb-5 flex flex-wrap gap-3">
          <SearchInput value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search customer, package, venue, or reference" className="basis-64" />
        </div>

        <Tabs value={tab} onChange={(value) => { setTab(value as EventGroup); setPage(1); }} tabs={tabs} />

        {error && <p role="alert" className="mt-4 mb-0 rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}

        {loading ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2" aria-busy="true">
            {Array.from({ length: 4 }, (_, index) => <div key={index} className="space-y-3 rounded-2xl border p-4"><Skeleton className="aspect-[16/7] w-full" /><Skeleton className="h-5 w-2/3" /><Skeleton className="h-4 w-full" /></div>)}
          </div>
        ) : error ? (
          <EmptyState title="Events could not be loaded" text="Retry to load the events assigned to your business." action={<Button type="button" variant="outline" onClick={() => void loadBookings()}>Try again</Button>} />
        ) : !pageView.rows.length ? (
          <EmptyState title={matched.length ? "No events match" : emptyCopy[tab].title} text={matched.length ? "Try another search, or pick a different stage." : emptyCopy[tab].text} />
        ) : (
          <>
            <p className="mt-4 mb-3 text-xs text-muted-foreground" aria-live="polite">{pageView.rows.length} of {grouped[tab].length} {grouped[tab].length === 1 ? "event" : "events"}</p>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {pageView.rows.map((booking) => {
                const nextStatus = nextEventStatus(booking.bookingStatus);
                const awaitingPayment = booking.bookingStatus === "COMPLETED" && booking.paymentStatus === "UNPAID";
                const paymentReceived = booking.paymentStatus === "PAID";
                return (
                  <article key={booking._id} className="overflow-hidden rounded-2xl border bg-card">
                    <div className="relative aspect-[16/7] overflow-hidden">
                      <SafeImage src={booking.packageSnapshot.images?.[0] ?? ""} alt={booking.packageSnapshot.name} />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-2"><StatusBadge status={booking.bookingStatus.toLowerCase()} /><StatusBadge status={booking.paymentStatus.toLowerCase()} /></div>
                    </div>
                    <div className="space-y-4 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="eyebrow">{booking.bookingNumber}</p>
                          <h2 className="heading mt-1 text-xl">{booking.packageSnapshot.name}</h2>
                          <p className="mt-1 text-sm text-muted-foreground">Customer: {booking.contactInformation.name}</p>
                        </div>
                        <p className="shrink-0 text-right"><span className="block text-lg font-semibold">{taka(booking.totalAmount)}</span><span className="text-xs text-muted-foreground">total booking amount</span></p>
                      </div>
                      <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                        <p className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="size-4 shrink-0 text-gold-ink" />{booking.eventType} · {day(booking.eventDate)}</p>
                        <p className="flex items-center gap-2 text-muted-foreground"><Clock3 className="size-4 shrink-0 text-gold-ink" />{timeRange(booking.eventTime, booking.eventEndTime)}</p>
                        <p className="flex items-center gap-2 text-muted-foreground"><Users className="size-4 shrink-0 text-gold-ink" />{booking.guestCount} guests</p>
                        <p className="flex min-w-0 items-center gap-2 text-muted-foreground"><MapPin className="size-4 shrink-0 text-gold-ink" /><span className="truncate">{booking.eventLocation}</span></p>
                        <p className="flex items-center gap-2 text-muted-foreground"><Phone className="size-4 shrink-0 text-gold-ink" />{booking.contactInformation.phone}</p>
                        <p className="flex min-w-0 items-center gap-2 text-muted-foreground"><Mail className="size-4 shrink-0 text-gold-ink" /><span className="truncate">{booking.contactInformation.email ?? "—"}</span></p>
                      </div>
                      <div className="border-t pt-4">
                        <Timeline status={booking.bookingStatus.toLowerCase() as Booking["status"]} />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          {paymentReceived ? (
                            <><Lock className="size-3.5 shrink-0" /><span className="text-primary">Payment received — confirmed by the payment system</span></>
                          ) : awaitingPayment ? (
                            <><Lock className="size-3.5 shrink-0" />Awaiting customer payment — only backend verification can mark this paid</>
                          ) : (
                            <>Payment unlocks once the event is marked Completed</>
                          )}
                        </p>
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button asChild size="sm" variant="outline"><Link href={`/booking/${booking._id}`}>View details</Link></Button>
                          {nextStatus && <Button type="button" size="sm" disabled={busyId === booking._id} onClick={() => setAction({ booking, status: nextStatus })}>Mark {titleCase(nextStatus.toLowerCase())}</Button>}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            <Pagination page={pageView.page} pages={pageView.pages} onPage={setPage} />
          </>
        )}
      </Card>

      <Dialog open={!!action} onOpenChange={(open: boolean) => { if (!open && !busyId) setAction(null); }}>
        {action && (
          <DialogContent
            title={action.status === "COMPLETED" ? "Mark this event as completed?" : `Move event to ${titleCase(action.status.toLowerCase())}?`}
            description={`${action.booking.bookingNumber} · ${action.booking.packageSnapshot.name} · ${day(action.booking.eventDate)} · ${action.booking.guestCount} guests · ${taka(action.booking.totalAmount)}.`}
            className="max-w-md"
          >
            <p className="text-sm text-muted-foreground">
              {action.status === "COMPLETED"
                ? "This confirms the catering service was delivered and unlocks full payment for the customer. The payment status itself changes only after backend payment verification — managers cannot mark a booking as paid."
                : "Event progress only moves forward through the confirmed workflow: Confirmed → Preparation → In Progress → Completed."}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={!!busyId} onClick={() => setAction(null)}>Go back</Button>
              <Button type="button" disabled={!!busyId} onClick={() => void confirmAction()}>{busyId ? "Updating…" : "Update status"}</Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
