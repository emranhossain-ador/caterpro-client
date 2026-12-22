"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, RefreshCw, Users } from "lucide-react";
import { EmptyState, PageHeader, StatusBadge } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Skeleton } from "@/components/ui/card";
import {
  ApiRequestError,
  getAdminBookings,
  getAllManagerProfiles,
  getBookingsForCurrentUser,
  type BookingRecord,
  type BookingStatus,
  type ManagerProfile,
} from "@/lib/api";
import { day, timeRange, titleCase } from "@/lib/formatters";
import { cn } from "@/lib/utils";

/** Statuses that reserve a slot (the server blocks conflicting bookings for these). */
const RESERVED_STATUSES: BookingStatus[] = ["PENDING", "CONFIRMED", "PREPARATION", "IN_PROGRESS"];

const STATUS_STYLE: Record<BookingStatus, string> = {
  PENDING: "border-gold/50 bg-gold/20 text-gold-ink",
  CONFIRMED: "border-primary/40 bg-primary/15 text-primary",
  PREPARATION: "border-amber-500/40 bg-amber-500/15 text-amber-600",
  IN_PROGRESS: "border-sky-500/40 bg-sky-500/15 text-sky-600",
  COMPLETED: "border-muted-foreground/30 bg-muted text-muted-foreground",
  REJECTED: "border-danger/30 bg-danger/10 text-danger line-through",
  CANCELLED: "border-muted-foreground/30 bg-muted text-muted-foreground line-through",
};

/** Event dates are stored as UTC midnight of the Dhaka calendar date, so the ISO prefix is the date key. */
const dateKeyOf = (eventDate: string) => eventDate.slice(0, 10);

const isReserved = (booking: BookingRecord) => RESERVED_STATUSES.includes(booking.bookingStatus);

export function BookingSchedule({ scope }: { scope: "manager" | "admin" }) {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [managers, setManagers] = useState<ManagerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => format(new Date(), "yyyy-MM-dd"));

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const [bookingResult, managerResult] = await Promise.allSettled([
        scope === "admin" ? getAdminBookings() : getBookingsForCurrentUser(),
        scope === "admin" ? getAllManagerProfiles() : Promise.resolve([] as ManagerProfile[]),
      ]);
      if (bookingResult.status === "rejected") {
        throw bookingResult.reason;
      }
      setBookings(bookingResult.value);
      setManagers(managerResult.status === "fulfilled" ? managerResult.value : []);
    } catch (requestError) {
      setError(requestError instanceof ApiRequestError ? requestError.message : "Unable to load the booking schedule. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const managerNameById = useMemo(
    () => new Map(managers.map((manager) => [manager._id, manager.businessName])),
    [managers],
  );

  const days = useMemo(
    () => eachDayOfInterval({ start: startOfWeek(month), end: endOfWeek(endOfMonth(month)) }),
    [month],
  );

  const byDate = useMemo(() => {
    const map = new Map<string, BookingRecord[]>();
    for (const booking of bookings) {
      const key = dateKeyOf(booking.eventDate);
      map.set(key, [...(map.get(key) ?? []), booking]);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.eventTime.localeCompare(b.eventTime));
    }
    return map;
  }, [bookings]);

  const selectedBookings = byDate.get(selectedDate) ?? [];
  const monthBookings = bookings
    .filter((booking) => dateKeyOf(booking.eventDate).startsWith(format(month, "yyyy-MM")))
    .sort((a, b) => `${dateKeyOf(a.eventDate)} ${a.eventTime}`.localeCompare(`${dateKeyOf(b.eventDate)} ${b.eventTime}`));
  const today = format(new Date(), "yyyy-MM-dd");

  return (
    <div className="space-y-5">
      <PageHeader
        title={scope === "admin" ? "Platform booking schedule" : "Booking schedule"}
        description={scope === "admin"
          ? "Reserved and released slots across every manager and package. Use it to spot double-booked or contested dates."
          : "Every package, date and time reserved by your bookings. Reserved slots block new bookings for the same package."}
        action={<Button type="button" variant="outline" onClick={() => void load(true)} disabled={loading || refreshing}><RefreshCw className={refreshing ? "animate-spin" : ""} /> Refresh</Button>}
      />

      {error && <p role="alert" className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Card className="min-w-0 p-3 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft /></Button>
            <h2 className="heading text-xl" aria-live="polite">{format(month, "MMMM yyyy")}</h2>
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={() => { const now = startOfMonth(new Date()); setMonth(now); setSelectedDate(today); }}>Today</Button>
              <Button variant="outline" size="icon" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight /></Button>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-7 gap-px" aria-busy="true">
              {Array.from({ length: 35 }, (_, index) => <Skeleton key={index} className="h-20" />)}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border bg-border text-center text-xs">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((label) => <div key={label} className="bg-muted py-2 font-medium">{label}</div>)}
              {days.map((date) => {
                const iso = format(date, "yyyy-MM-dd");
                const entries = byDate.get(iso) ?? [];
                const reserved = entries.filter(isReserved);
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDate(iso)}
                    aria-pressed={selectedDate === iso}
                    aria-label={`${format(date, "d MMMM yyyy")}, ${reserved.length} reserved ${reserved.length === 1 ? "slot" : "slots"}`}
                    className={cn(
                      "min-h-16 min-w-0 bg-card p-1 text-left align-top transition-colors hover:bg-muted/60 sm:min-h-24",
                      !isSameMonth(date, month) && "text-muted-foreground/50",
                      selectedDate === iso && "ring-2 ring-gold ring-inset",
                    )}
                  >
                    <span className={cn("inline-grid size-6 place-items-center rounded-full", iso === today && "bg-gold text-[#1b1406]")}>{format(date, "d")}</span>
                    <span className="mt-1 hidden space-y-0.5 sm:block">
                      {reserved.slice(0, 2).map((booking) => (
                        <span key={booking._id} className={cn("block truncate rounded border px-1 py-0.5 text-[10px]", STATUS_STYLE[booking.bookingStatus])}>
                          {booking.eventTime} {booking.packageSnapshot.name}
                        </span>
                      ))}
                      {reserved.length > 2 && <span className="block px-1 text-[10px] text-muted-foreground">+{reserved.length - 2} more</span>}
                    </span>
                    {!!reserved.length && <span className="mt-1 flex gap-1 sm:hidden">{reserved.slice(0, 3).map((booking) => <span key={booking._id} className={cn("size-1.5 rounded-full", booking.bookingStatus === "PENDING" ? "bg-gold" : "bg-primary")} />)}</span>}
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-gold" /> Pending hold</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-primary" /> Confirmed or in progress</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-muted-foreground/50" /> Completed</span>
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="min-w-0">
            <CardTitle>{day(selectedDate)}</CardTitle>
            {loading ? (
              <div className="space-y-3" aria-busy="true"><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
            ) : !selectedBookings.length ? (
              <EmptyState title="No bookings on this date" text="Pick a highlighted day on the calendar to see its reserved slots." />
            ) : (
              <ul className="divide-y">
                {selectedBookings.map((booking) => (
                  <li key={booking._id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{booking.packageSnapshot.name}</p>
                        <p className="eyebrow">{booking.bookingNumber}</p>
                      </div>
                      <StatusBadge status={booking.bookingStatus.toLowerCase()} />
                    </div>
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Clock3 className="size-4 shrink-0 text-gold-ink" />{timeRange(booking.eventTime, booking.eventEndTime)}</p>
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Users className="size-4 shrink-0 text-gold-ink" />{booking.contactInformation.name} · {booking.guestCount} guests</p>
                    {scope === "admin" && (
                      <p className="text-xs text-muted-foreground">Manager: {managerNameById.get(booking.managerId) ?? booking.managerId}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="min-w-0">
            <CardTitle>Reserved slots in {format(month, "MMMM")}</CardTitle>
            {loading ? (
              <div className="space-y-2" aria-busy="true"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
            ) : !monthBookings.length ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays className="size-4" />Nothing booked this month.</p>
            ) : (
              <ul className="max-h-96 divide-y overflow-y-auto text-sm">
                {monthBookings.map((booking) => (
                  <li key={booking._id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="min-w-0">
                      <button type="button" className="truncate font-medium hover:underline" onClick={() => { setSelectedDate(dateKeyOf(booking.eventDate)); }}>
                        {day(dateKeyOf(booking.eventDate))} · {timeRange(booking.eventTime, booking.eventEndTime)}
                      </button>
                      <span className="block truncate text-xs text-muted-foreground">{booking.packageSnapshot.name} · {booking.contactInformation.name}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {!isReserved(booking) && <span className="text-xs text-muted-foreground">{titleCase(booking.bookingStatus.toLowerCase())}</span>}
                      <StatusBadge status={booking.bookingStatus.toLowerCase()} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
