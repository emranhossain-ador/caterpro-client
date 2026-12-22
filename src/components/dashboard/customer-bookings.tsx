"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock3, MapPin, RefreshCw, Users } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, PageHeader, Pagination, SearchInput, StatusBadge } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { ApiRequestError, cancelBooking, deleteBookingFromCustomerHistory, getBookingsForCurrentUser, type BookingRecord, type BookingStatus } from "@/lib/api";
import { day, taka, titleCase } from "@/lib/formatters";
import { paginate } from "./tables";

const STATUS_OPTIONS: { value: BookingStatus | ""; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PREPARATION", label: "Preparation" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

function BookingDetailsDialog({ booking, onClose }: { booking: BookingRecord | null; onClose: () => void }) {
  return (
    <Dialog open={!!booking} onOpenChange={(open: boolean) => { if (!open) onClose(); }}>
      {booking && (
        <DialogContent title={booking.packageSnapshot.name} description={`Booking ${booking.bookingNumber}`} className="max-w-2xl">
          <div className="relative mb-4 aspect-[16/7] overflow-hidden rounded-xl">
            <SafeImage src={booking.packageSnapshot.images[0] ?? ""} alt={booking.packageSnapshot.name} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={booking.bookingStatus.toLowerCase()} />
            <StatusBadge status={booking.paymentStatus.toLowerCase()} />
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-x-6 divide-y text-sm sm:grid-cols-2 sm:divide-y-0">
            <div className="py-2.5"><dt className="text-xs text-muted-foreground">Event</dt><dd className="mt-0.5 font-medium">{booking.eventType}</dd></div>
            <div className="py-2.5"><dt className="text-xs text-muted-foreground">Date and time</dt><dd className="mt-0.5 font-medium">{day(booking.eventDate)} · {booking.eventTime}</dd></div>
            <div className="border-t py-2.5"><dt className="text-xs text-muted-foreground">Venue</dt><dd className="mt-0.5 font-medium">{booking.eventLocation}</dd></div>
            <div className="border-t py-2.5"><dt className="text-xs text-muted-foreground">Guest count</dt><dd className="mt-0.5 font-medium">{booking.guestCount}</dd></div>
            <div className="border-t py-2.5"><dt className="text-xs text-muted-foreground">Contact</dt><dd className="mt-0.5 font-medium">{booking.contactInformation.name} · {booking.contactInformation.phone}</dd></div>
            <div className="border-t py-2.5"><dt className="text-xs text-muted-foreground">Package price</dt><dd className="mt-0.5 font-medium">{taka(booking.pricePerPerson)} per person</dd></div>
            <div className="border-t py-2.5"><dt className="text-xs text-muted-foreground">Estimated total</dt><dd className="mt-0.5 font-semibold">{taka(booking.totalAmount)}</dd></div>
            <div className="border-t py-2.5"><dt className="text-xs text-muted-foreground">Reference</dt><dd className="mt-0.5 font-medium">{booking.bookingNumber}</dd></div>
          </dl>
          <div className="mt-4 rounded-xl border p-4">
            <h3 className="text-sm font-semibold">Package menu snapshot</h3>
            {booking.packageSnapshot.description && <p className="mt-1 text-sm text-muted-foreground">{booking.packageSnapshot.description}</p>}
            {booking.packageSnapshot.menuItems.length ? (
              <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {booking.packageSnapshot.menuItems.map((item, index) => (
                  <li key={`${item.name}-${index}`} className="flex items-center gap-2.5 text-sm">
                    <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted"><SafeImage src={item.image ?? ""} alt="" sizes="40px" /></span>
                    <span className="min-w-0"><span className="block truncate font-medium">{item.name}</span><span className="text-xs text-muted-foreground">{titleCase(item.category.toLowerCase())}</span></span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-sm text-muted-foreground">No menu items were recorded.</p>}
          </div>
          {booking.specialInstructions && <div className="mt-4 rounded-xl bg-muted p-4"><h3 className="text-sm font-semibold">Special instructions</h3><p className="mt-1 text-sm text-muted-foreground">{booking.specialInstructions}</p></div>}
          {!!booking.statusHistory.length && (
            <div className="mt-4">
              <h3 className="text-sm font-semibold">Request history</h3>
              <ol className="mt-2 space-y-2">
                {booking.statusHistory.map((item, index) => (
                  <li key={`${item.status}-${item.changedAt}-${index}`} className="flex items-start justify-between gap-3 text-sm">
                    <span className="font-medium">{titleCase(item.status.toLowerCase())}{item.note ? <span className="ml-2 font-normal text-muted-foreground">{item.note}</span> : null}</span>
                    <time className="shrink-0 text-xs text-muted-foreground">{day(item.changedAt)}</time>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}

export function CustomerBookingsView() {
  const { user } = useStore();
  const userId = user?.id;
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<BookingStatus | "">("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [detailsBooking, setDetailsBooking] = useState<BookingRecord | null>(null);
  const [cancelBookingCandidate, setCancelBookingCandidate] = useState<BookingRecord | null>(null);
  const [removeBookingCandidate, setRemoveBookingCandidate] = useState<BookingRecord | null>(null);

  const loadBookings = useCallback(async (silent = false) => {
    if (!userId) return;
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      setBookings(await getBookingsForCurrentUser());
    } catch (requestError) {
      setError(requestError instanceof ApiRequestError
        ? requestError.message
        : "Unable to load your bookings. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const filteredBookings = useMemo(() => {
    const term = search.trim().toLowerCase();
    return bookings.filter((booking) => {
      const matchesSearch = !term || `${booking.bookingNumber} ${booking.packageSnapshot.name} ${booking.eventType} ${booking.eventLocation}`.toLowerCase().includes(term);
      return matchesSearch && (!status || booking.bookingStatus === status);
    });
  }, [bookings, search, status]);
  const pageView = paginate(filteredBookings, page, 6);

  async function confirmCancel() {
    if (!cancelBookingCandidate) return;
    setBusyId(cancelBookingCandidate._id);
    try {
      const cancelled = await cancelBooking(cancelBookingCandidate._id);
      setBookings((current) => current.map((booking) => booking._id === cancelled._id ? cancelled : booking));
      setCancelBookingCandidate(null);
      toast.success("Booking request cancelled", { description: cancelled.bookingNumber });
    } catch (requestError) {
      toast.error("Could not cancel booking", {
        description: requestError instanceof ApiRequestError ? requestError.message : "Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function confirmRemove() {
    if (!removeBookingCandidate) return;
    setBusyId(removeBookingCandidate._id);
    try {
      await deleteBookingFromCustomerHistory(removeBookingCandidate._id);
      setBookings((current) => current.filter((booking) => booking._id !== removeBookingCandidate._id));
      setRemoveBookingCandidate(null);
      toast.success("Booking removed", { description: "This booking has been removed from your history." });
    } catch (requestError) {
      toast.error("Could not remove booking", {
        description: requestError instanceof ApiRequestError ? requestError.message : "Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="My bookings"
        description="Track your package requests and cancel while they are still pending."
        action={
          <Button type="button" variant="outline" onClick={() => void loadBookings(true)} disabled={loading || refreshing}>
            <RefreshCw className={refreshing ? "animate-spin" : ""} /> Refresh
          </Button>
        }
      />

      <Card className="min-w-0">
        <div className="mb-5 flex flex-wrap gap-3">
          <SearchInput
            value={search}
            onChange={(value) => { setSearch(value); setPage(1); }}
            placeholder="Search package, event, venue, or reference"
            className="basis-64"
          />
          <NativeSelect aria-label="Filter bookings by status" className="w-auto" value={status} onChange={(event) => { setStatus(event.target.value as BookingStatus | ""); setPage(1); }}>
            {STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </NativeSelect>
        </div>

        {error && <p role="alert" className="mb-4 rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2" aria-busy="true">
            {Array.from({ length: 4 }, (_, index) => <div key={index} className="space-y-3 rounded-2xl border p-4"><Skeleton className="aspect-[16/7] w-full" /><Skeleton className="h-5 w-2/3" /><Skeleton className="h-4 w-full" /></div>)}
          </div>
        ) : error ? (
          <EmptyState title="Bookings could not be loaded" text="Retry to load your latest package requests." action={<Button type="button" variant="outline" onClick={() => void loadBookings()}>Try again</Button>} />
        ) : !filteredBookings.length ? (
          <EmptyState
            title={bookings.length ? "No bookings match" : "No bookings yet"}
            text={bookings.length ? "Try a different search or status filter." : "Once you request a package, it will appear here with its status and event details."}
            action={<Button asChild><Link href="/packages">Browse packages</Link></Button>}
          />
        ) : (
          <>
            <p className="mb-3 text-xs text-muted-foreground" aria-live="polite">{filteredBookings.length} {filteredBookings.length === 1 ? "booking" : "bookings"}</p>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {pageView.rows.map((booking) => (
                <article key={booking._id} className="overflow-hidden rounded-2xl border bg-card">
                  <div className="relative aspect-[16/7] overflow-hidden">
                    <SafeImage src={booking.packageSnapshot.images[0] ?? ""} alt={booking.packageSnapshot.name} />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-2"><StatusBadge status={booking.bookingStatus.toLowerCase()} /><StatusBadge status={booking.paymentStatus.toLowerCase()} /></div>
                  </div>
                  <div className="space-y-4 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0"><p className="eyebrow">{booking.packageSnapshot.categoryName ?? "Catering package"}</p><h2 className="heading mt-1 text-xl">{booking.packageSnapshot.name}</h2><p className="mt-1 text-xs text-muted-foreground">Ref: {booking.bookingNumber}</p></div>
                      <p className="shrink-0 text-right"><span className="block text-lg font-semibold">{taka(booking.totalAmount)}</span><span className="text-xs text-muted-foreground">estimated total</span></p>
                    </div>
                    <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                      <p className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="size-4 shrink-0 text-gold-ink" />{booking.eventType} · {day(booking.eventDate)}</p>
                      <p className="flex items-center gap-2 text-muted-foreground"><Clock3 className="size-4 shrink-0 text-gold-ink" />{booking.eventTime}</p>
                      <p className="flex items-center gap-2 text-muted-foreground"><Users className="size-4 shrink-0 text-gold-ink" />{booking.guestCount} guests</p>
                      <p className="flex min-w-0 items-center gap-2 text-muted-foreground"><MapPin className="size-4 shrink-0 text-gold-ink" /><span className="truncate">{booking.eventLocation}</span></p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
                      <Button type="button" size="sm" variant="outline" onClick={() => setDetailsBooking(booking)}>Booking details</Button>
                      {booking.bookingStatus === "PENDING" && (
                        <Button type="button" size="sm" variant="destructive" disabled={busyId === booking._id} onClick={() => setCancelBookingCandidate(booking)}>
                          {busyId === booking._id ? "Cancelling…" : "Cancel request"}
                        </Button>
                      )}
                      {(booking.bookingStatus === "CANCELLED" || booking.bookingStatus === "REJECTED") && (
                        <Button type="button" size="sm" variant="ghost" disabled={busyId === booking._id} onClick={() => setRemoveBookingCandidate(booking)}>
                          {busyId === booking._id ? "Removing…" : "Remove"}
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <Pagination page={pageView.page} pages={pageView.pages} onPage={setPage} />
          </>
        )}
      </Card>

      <BookingDetailsDialog booking={detailsBooking} onClose={() => setDetailsBooking(null)} />
      <Dialog open={!!cancelBookingCandidate} onOpenChange={(open: boolean) => { if (!open && !busyId) setCancelBookingCandidate(null); }}>
        {cancelBookingCandidate && (
          <DialogContent title="Cancel this booking request?" description={`${cancelBookingCandidate.bookingNumber} for ${cancelBookingCandidate.packageSnapshot.name} will be cancelled.`} className="max-w-md">
            <p className="text-sm text-muted-foreground">Only pending requests can be cancelled. This action cannot be undone.</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={!!busyId} onClick={() => setCancelBookingCandidate(null)}>Keep request</Button>
              <Button type="button" variant="destructive" disabled={!!busyId} onClick={() => void confirmCancel()}>{busyId ? "Cancelling…" : "Cancel booking"}</Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
      <Dialog open={!!removeBookingCandidate} onOpenChange={(open: boolean) => { if (!open && !busyId) setRemoveBookingCandidate(null); }}>
        {removeBookingCandidate && (
          <DialogContent title="Remove this booking?" description={`${removeBookingCandidate.bookingNumber} for ${removeBookingCandidate.packageSnapshot.name} will be removed from your bookings.`} className="max-w-md">
            <p className="text-sm text-muted-foreground">This booking is {(removeBookingCandidate.bookingStatus === "REJECTED" ? "rejected" : "cancelled")}. Removing it hides it from your history. The caterer will still retain the request record.</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={!!busyId} onClick={() => setRemoveBookingCandidate(null)}>Keep it</Button>
              <Button type="button" variant="destructive" disabled={!!busyId} onClick={() => void confirmRemove()}>{busyId ? "Removing…" : "Remove booking"}</Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
