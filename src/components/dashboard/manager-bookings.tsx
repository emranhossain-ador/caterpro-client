"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock3, MapPin, RefreshCw, Users } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, PageHeader, Pagination, SearchInput, StatusBadge } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/input";
import { ApiRequestError, getBookingsForCurrentUser, updateBookingStatus, type BookingRecord, type BookingStatus } from "@/lib/api";
import { day, taka, titleCase } from "@/lib/formatters";
import { paginate } from "./tables";

type ManagerAction = { booking: BookingRecord; status: BookingStatus };

const STATUS_FILTERS: { value: BookingStatus | ""; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "PENDING", label: "Pending requests" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PREPARATION", label: "Preparation" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

function nextManagerAction(status: BookingStatus): BookingStatus | null {
  if (status === "CONFIRMED") return "PREPARATION";
  if (status === "PREPARATION") return "IN_PROGRESS";
  if (status === "IN_PROGRESS") return "COMPLETED";
  return null;
}

function ManagerBookingDetails({ booking, onClose }: { booking: BookingRecord | null; onClose: () => void }) {
  return (
    <Dialog open={!!booking} onOpenChange={(open: boolean) => { if (!open) onClose(); }}>
      {booking && (
        <DialogContent title={booking.packageSnapshot.name} description={`Booking request ${booking.bookingNumber}`} className="max-w-2xl">
          <div className="relative mb-4 aspect-[16/7] overflow-hidden rounded-xl">
            <SafeImage src={booking.packageSnapshot.images?.[0] ?? ""} alt={booking.packageSnapshot.name} />
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={booking.bookingStatus.toLowerCase()} />
            <StatusBadge status={booking.paymentStatus.toLowerCase()} />
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-x-6 divide-y text-sm sm:grid-cols-2 sm:divide-y-0">
            <div className="py-2.5"><dt className="text-xs text-muted-foreground">Customer</dt><dd className="mt-0.5 font-medium">{booking.contactInformation.name}</dd></div>
            <div className="py-2.5"><dt className="text-xs text-muted-foreground">Contact</dt><dd className="mt-0.5 font-medium">{booking.contactInformation.phone}{booking.contactInformation.email ? ` · ${booking.contactInformation.email}` : ""}</dd></div>
            <div className="border-t py-2.5"><dt className="text-xs text-muted-foreground">Event type</dt><dd className="mt-0.5 font-medium">{booking.eventType}</dd></div>
            <div className="border-t py-2.5"><dt className="text-xs text-muted-foreground">Date and time</dt><dd className="mt-0.5 font-medium">{day(booking.eventDate)} · {booking.eventTime}</dd></div>
            <div className="border-t py-2.5"><dt className="text-xs text-muted-foreground">Venue</dt><dd className="mt-0.5 font-medium">{booking.eventLocation}</dd></div>
            <div className="border-t py-2.5"><dt className="text-xs text-muted-foreground">Guest count</dt><dd className="mt-0.5 font-medium">{booking.guestCount}</dd></div>
            <div className="border-t py-2.5"><dt className="text-xs text-muted-foreground">Fixed package price</dt><dd className="mt-0.5 font-medium">{taka(booking.pricePerPerson)} per person</dd></div>
            <div className="border-t py-2.5"><dt className="text-xs text-muted-foreground">Total amount</dt><dd className="mt-0.5 font-semibold">{taka(booking.totalAmount)}</dd></div>
          </dl>
          <div className="mt-4 rounded-xl border p-4">
            <h3 className="text-sm font-semibold">Included package menu</h3>
            {booking.packageSnapshot.description && <p className="mt-1 text-sm text-muted-foreground">{booking.packageSnapshot.description}</p>}
            {booking.packageSnapshot.menuItems?.length ? (
              <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {booking.packageSnapshot.menuItems.map((item, index) => (
                  <li key={`${item.name}-${index}`} className="flex items-center gap-2.5 text-sm">
                    <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted"><SafeImage src={item.image ?? ""} alt="" sizes="40px" /></span>
                    <span className="min-w-0"><span className="block truncate font-medium">{item.name}</span><span className="text-xs text-muted-foreground">{titleCase(item.category.toLowerCase())}</span></span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-sm text-muted-foreground">No menu items were saved in this booking snapshot.</p>}
          </div>
          {booking.specialInstructions && <div className="mt-4 rounded-xl bg-muted p-4"><h3 className="text-sm font-semibold">Customer instructions</h3><p className="mt-1 text-sm text-muted-foreground">{booking.specialInstructions}</p></div>}
          {!!booking.statusHistory?.length && (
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

export function ManagerBookingsView() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<BookingStatus | "">("PENDING");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [detailsBooking, setDetailsBooking] = useState<BookingRecord | null>(null);
  const [action, setAction] = useState<ManagerAction | null>(null);

  const loadBookings = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      setBookings(await getBookingsForCurrentUser());
    } catch (requestError) {
      setError(requestError instanceof ApiRequestError ? requestError.message : "Unable to load booking requests. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const filteredBookings = useMemo(() => {
    const term = search.trim().toLowerCase();
    return bookings.filter((booking) => {
      const matchesSearch = !term || `${booking.bookingNumber} ${booking.contactInformation.name} ${booking.packageSnapshot.name} ${booking.eventType} ${booking.eventLocation}`.toLowerCase().includes(term);
      return matchesSearch && (!status || booking.bookingStatus === status);
    });
  }, [bookings, search, status]);
  const pageView = paginate(filteredBookings, page, 8);

  async function confirmAction() {
    if (!action) return;
    setBusyId(action.booking._id);
    try {
      const updated = await updateBookingStatus(action.booking._id, action.status);
      setBookings((current) => current.map((booking) => booking._id === updated._id ? updated : booking));
      toast.success(action.status === "REJECTED" ? "Booking request rejected" : action.status === "CONFIRMED" ? "Booking request accepted" : `Booking moved to ${titleCase(action.status.toLowerCase())}`,
        { description: updated.bookingNumber });
      setAction(null);
    } catch (requestError) {
      toast.error("Could not update booking", {
        description: requestError instanceof ApiRequestError ? requestError.message : "Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Booking requests"
        description="Review customer details and package snapshots. Package prices are fixed—quotations and per-booking price changes are not available."
        action={<Button type="button" variant="outline" onClick={() => void loadBookings(true)} disabled={loading || refreshing}><RefreshCw className={refreshing ? "animate-spin" : ""} /> Refresh</Button>}
      />

      <Card className="min-w-0">
        <div className="mb-5 flex flex-wrap gap-3">
          <SearchInput value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search customer, package, event, venue, or reference" className="basis-64" />
          <NativeSelect aria-label="Filter booking requests by status" className="w-auto" value={status} onChange={(event) => { setStatus(event.target.value as BookingStatus | ""); setPage(1); }}>
            {STATUS_FILTERS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </NativeSelect>
        </div>

        {error && <p role="alert" className="mb-4 rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2" aria-busy="true">
            {Array.from({ length: 4 }, (_, index) => <div key={index} className="space-y-3 rounded-2xl border p-4"><Skeleton className="aspect-[16/7] w-full" /><Skeleton className="h-5 w-2/3" /><Skeleton className="h-4 w-full" /></div>)}
          </div>
        ) : error ? (
          <EmptyState title="Booking requests could not be loaded" text="Retry to load requests assigned to your business." action={<Button type="button" variant="outline" onClick={() => void loadBookings()}>Try again</Button>} />
        ) : !filteredBookings.length ? (
          <EmptyState title={bookings.length ? "No requests match" : "No booking requests yet"} text={bookings.length ? "Try another search or status filter." : "Customer requests for your packages will appear here."} />
        ) : (
          <>
            <p className="mb-3 text-xs text-muted-foreground" aria-live="polite">{filteredBookings.length} {filteredBookings.length === 1 ? "booking request" : "booking requests"}</p>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {pageView.rows.map((booking) => {
                const nextStatus = nextManagerAction(booking.bookingStatus);
                return (
                  <article key={booking._id} className="overflow-hidden rounded-2xl border bg-card">
                    <div className="relative aspect-[16/7] overflow-hidden">
                      <SafeImage src={booking.packageSnapshot.images?.[0] ?? ""} alt={booking.packageSnapshot.name} />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-2"><StatusBadge status={booking.bookingStatus.toLowerCase()} /><StatusBadge status={booking.paymentStatus.toLowerCase()} /></div>
                    </div>
                    <div className="space-y-4 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0"><p className="eyebrow">{booking.bookingNumber}</p><h2 className="heading mt-1 text-xl">{booking.packageSnapshot.name}</h2><p className="mt-1 text-sm text-muted-foreground">Customer: {booking.contactInformation.name}</p></div>
                        <p className="shrink-0 text-right"><span className="block text-lg font-semibold">{taka(booking.totalAmount)}</span><span className="text-xs text-muted-foreground">fixed package total</span></p>
                      </div>
                      <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                        <p className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="size-4 shrink-0 text-gold-ink" />{booking.eventType} · {day(booking.eventDate)}</p>
                        <p className="flex items-center gap-2 text-muted-foreground"><Clock3 className="size-4 shrink-0 text-gold-ink" />{booking.eventTime}</p>
                        <p className="flex items-center gap-2 text-muted-foreground"><Users className="size-4 shrink-0 text-gold-ink" />{booking.guestCount} guests</p>
                        <p className="flex min-w-0 items-center gap-2 text-muted-foreground"><MapPin className="size-4 shrink-0 text-gold-ink" /><span className="truncate">{booking.eventLocation}</span></p>
                      </div>
                      <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
                        <Button type="button" size="sm" variant="outline" onClick={() => setDetailsBooking(booking)}>View complete details</Button>
                        {booking.bookingStatus === "PENDING" && <>
                          <Button type="button" size="sm" variant="outline" disabled={busyId === booking._id} onClick={() => setAction({ booking, status: "REJECTED" })}>Reject</Button>
                          <Button type="button" size="sm" disabled={busyId === booking._id} onClick={() => setAction({ booking, status: "CONFIRMED" })}>Accept</Button>
                        </>}
                        {nextStatus && <Button type="button" size="sm" disabled={busyId === booking._id} onClick={() => setAction({ booking, status: nextStatus })}>Mark {titleCase(nextStatus.toLowerCase())}</Button>}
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

      <ManagerBookingDetails booking={detailsBooking} onClose={() => setDetailsBooking(null)} />
      <Dialog open={!!action} onOpenChange={(open: boolean) => { if (!open && !busyId) setAction(null); }}>
        {action && (
          <DialogContent
            title={action.status === "REJECTED" ? "Reject this booking request?" : action.status === "CONFIRMED" ? "Accept this booking request?" : `Move booking to ${titleCase(action.status.toLowerCase())}?`}
            description={`${action.booking.bookingNumber} · ${action.booking.packageSnapshot.name} · ${action.booking.guestCount} guests · ${taka(action.booking.totalAmount)} fixed total.`}
            className="max-w-md"
          >
            <p className="text-sm text-muted-foreground">The selected package price is fixed. You cannot edit the price or send a quotation for this request.</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={!!busyId} onClick={() => setAction(null)}>Go back</Button>
              <Button type="button" variant={action.status === "REJECTED" ? "destructive" : "default"} disabled={!!busyId} onClick={() => void confirmAction()}>{busyId ? "Updating…" : action.status === "REJECTED" ? "Reject request" : action.status === "CONFIRMED" ? "Accept request" : "Update status"}</Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
