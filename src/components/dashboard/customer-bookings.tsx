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
import { day, taka, timeRange } from "@/lib/formatters";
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
                    <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                      <StatusBadge status={booking.bookingStatus.toLowerCase()} />
                      <StatusBadge status={booking.paymentStatus.toLowerCase()} />
                    </div>
                  </div>
                  <div className="space-y-4 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0"><p className="eyebrow">{booking.packageSnapshot.categoryName ?? "Catering package"}</p><h2 className="heading mt-1 text-xl">{booking.packageSnapshot.name}</h2><p className="mt-1 text-xs text-muted-foreground">Ref: {booking.bookingNumber}</p></div>
                      <p className="shrink-0 text-right"><span className="block text-lg font-semibold">{taka(booking.totalAmount)}</span><span className="text-xs text-muted-foreground">estimated total</span></p>
                    </div>
                    <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                      <p className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="size-4 shrink-0 text-gold-ink" />{booking.eventType} · {day(booking.eventDate)}</p>
                      <p className="flex items-center gap-2 text-muted-foreground"><Clock3 className="size-4 shrink-0 text-gold-ink" />{timeRange(booking.eventTime, booking.eventEndTime)}</p>
                      <p className="flex items-center gap-2 text-muted-foreground"><Users className="size-4 shrink-0 text-gold-ink" />{booking.guestCount} guests</p>
                      <p className="flex min-w-0 items-center gap-2 text-muted-foreground"><MapPin className="size-4 shrink-0 text-gold-ink" /><span className="truncate">{booking.eventLocation}</span></p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
                      <Button asChild size="sm" variant="outline"><Link href={`/booking/${booking._id}`}>View details</Link></Button>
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
