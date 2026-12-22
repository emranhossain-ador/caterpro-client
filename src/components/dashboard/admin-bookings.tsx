"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Flag, MapPin, RefreshCw, ShieldAlert, Users } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, PageHeader, Pagination, SearchInput, StatCard, StatusBadge } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Skeleton, Table } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import {
  ApiRequestError,
  getAdminBookings,
  getAllManagerProfiles,
  handleBookingIssue,
  reviewBookingAsAdmin,
  type AdminBookingFilters,
  type BookingIssueStatus,
  type BookingPaymentStatus,
  type BookingRecord,
  type BookingStatus,
  type ManagerProfile,
} from "@/lib/api";
import { day, taka, timeRange, titleCase } from "@/lib/formatters";
import { paginate } from "./tables";

const BOOKING_STATUSES: { value: BookingStatus | ""; label: string }[] = [
  { value: "", label: "All booking statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PREPARATION", label: "Preparation" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

const PAYMENT_STATUSES: { value: BookingPaymentStatus | ""; label: string }[] = [
  { value: "", label: "All payment statuses" },
  { value: "UNPAID", label: "Unpaid" },
  { value: "PAID", label: "Paid" },
];

const ISSUE_STATUSES: { value: BookingIssueStatus | ""; label: string }[] = [
  { value: "", label: "Any reported issue" },
  { value: "OPEN", label: "Open issues" },
  { value: "RESOLVED", label: "Resolved issues" },
  { value: "DISMISSED", label: "Dismissed issues" },
];

type IssueAction = {
  booking: BookingRecord;
  status: Exclude<BookingIssueStatus, "OPEN">;
};

function IssueBadge({ booking }: { booking: BookingRecord }) {
  const issue = booking.reportedIssue;
  if (!issue) return <span className="text-xs text-muted-foreground">No issue</span>;
  const className = issue.status === "OPEN"
    ? "border-danger/30 bg-danger/10 text-danger"
    : issue.status === "RESOLVED"
      ? "border-primary/25 bg-primary/10 text-primary"
      : "border bg-muted text-muted-foreground";
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${className}`}>
      Issue {titleCase(issue.status.toLowerCase())}
    </span>
  );
}

function FraudBadge({ booking }: { booking: BookingRecord }) {
  if (!booking.isFlaggedFraudulent) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-danger/30 bg-danger/10 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-danger">
      <Flag className="size-3" /> Fraud flagged
    </span>
  );
}

function MobileBookingCard({
  booking,
  managerName,
  busy,
  onResolveIssue,
  onDismissIssue,
  onFraudReview,
}: {
  booking: BookingRecord;
  managerName: string;
  busy: boolean;
  onResolveIssue: () => void;
  onDismissIssue: () => void;
  onFraudReview: () => void;
}) {
  return (
    <article className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="relative aspect-[16/7] overflow-hidden">
        <SafeImage src={booking.packageSnapshot.images?.[0] ?? ""} alt={booking.packageSnapshot.name} />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <StatusBadge status={booking.bookingStatus.toLowerCase()} />
          <StatusBadge status={booking.paymentStatus.toLowerCase()} />
        </div>
        {booking.isFlaggedFraudulent && (
          <div className="absolute top-3 right-3"><FraudBadge booking={booking} /></div>
        )}
      </div>

      <div className="space-y-4 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow">{booking.bookingNumber}</p>
            <h3 className="heading mt-1 text-lg leading-snug">{booking.packageSnapshot.name}</h3>
          </div>
          <p className="shrink-0 text-right">
            <span className="block text-lg font-semibold">{taka(booking.totalAmount)}</span>
            <span className="text-xs text-muted-foreground">total</span>
          </p>
        </div>

        <div className="space-y-2 text-sm">
          <p className="flex items-start justify-between gap-3"><span className="shrink-0 text-muted-foreground">Customer</span><span className="text-right font-medium">{booking.contactInformation.name}</span></p>
          <p className="flex items-start justify-between gap-3"><span className="shrink-0 text-muted-foreground">Manager</span><span className="text-right font-medium">{managerName}</span></p>
          <p className="flex items-start justify-between gap-3"><span className="flex shrink-0 items-center gap-1.5 text-muted-foreground"><CalendarDays className="size-4" />Event</span><span className="text-right font-medium">{booking.eventType}<span className="block text-xs font-normal text-muted-foreground">{day(booking.eventDate)} · {timeRange(booking.eventTime, booking.eventEndTime)}</span></span></p>
          <p className="flex items-start justify-between gap-3"><span className="flex shrink-0 items-center gap-1.5 text-muted-foreground"><MapPin className="size-4" />Venue</span><span className="min-w-0 truncate text-right font-medium">{booking.eventLocation}</span></p>
          <p className="flex items-start justify-between gap-3"><span className="flex shrink-0 items-center gap-1.5 text-muted-foreground"><Users className="size-4" />Guests</span><span className="font-medium">{booking.guestCount}</span></p>
        </div>

        {booking.reportedIssue && (
          <div className="rounded-xl border border-danger/25 bg-danger/5 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-danger"><ShieldAlert className="size-4" /> Reported issue</span>
              <IssueBadge booking={booking} />
            </div>
            <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{booking.reportedIssue.description}</p>
          </div>
        )}

        <div className="space-y-2 border-t pt-3">
          <div className="flex gap-2">
            <Button asChild variant="outline" className="min-h-10 flex-1"><Link href={`/booking/${booking._id}`}>View details</Link></Button>
            <Button type="button" variant="ghost" className="min-h-10 flex-1" disabled={busy} onClick={onFraudReview}>{booking.isFlaggedFraudulent ? "Clear fraud flag" : "Flag fraud"}</Button>
          </div>
          {booking.reportedIssue?.status === "OPEN" && (
            <div className="flex gap-2">
              <Button type="button" size="sm" className="min-h-10 flex-1" disabled={busy} onClick={onResolveIssue}>Resolve issue</Button>
              <Button type="button" size="sm" variant="ghost" className="min-h-10 flex-1" disabled={busy} onClick={onDismissIssue}>Dismiss</Button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export function AdminBookingsView() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [managers, setManagers] = useState<ManagerProfile[]>([]);
  const [managerError, setManagerError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [managerId, setManagerId] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<BookingPaymentStatus | "">("");
  const [bookingStatus, setBookingStatus] = useState<BookingStatus | "">("");
  const [issueStatus, setIssueStatus] = useState<BookingIssueStatus | "">("");
  const [fraudulent, setFraudulent] = useState<"" | "true" | "false">("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [issueAction, setIssueAction] = useState<IssueAction | null>(null);
  const [issueNote, setIssueNote] = useState("");
  const [fraudBooking, setFraudBooking] = useState<BookingRecord | null>(null);
  const [fraudReason, setFraudReason] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [cancelFraudulentBooking, setCancelFraudulentBooking] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setCustomerSearch(searchInput.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const filters = useMemo<AdminBookingFilters>(() => ({
    customerSearch,
    managerId,
    eventDate,
    paymentStatus,
    bookingStatus,
    issueStatus,
    fraudulent: fraudulent === "" ? undefined : fraudulent === "true",
  }), [bookingStatus, customerSearch, eventDate, fraudulent, issueStatus, managerId, paymentStatus]);

  const loadBookings = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const [bookingResult, managerResult] = await Promise.allSettled([
        getAdminBookings(filters),
        getAllManagerProfiles(),
      ]);

      if (bookingResult.status === "fulfilled") {
        setBookings(bookingResult.value);
      } else {
        setError(bookingResult.reason instanceof ApiRequestError
          ? bookingResult.reason.message
          : "Unable to load bookings. Please try again.");
      }

      if (managerResult.status === "fulfilled") {
        setManagers(managerResult.value);
        setManagerError("");
      } else {
        setManagerError(managerResult.reason instanceof ApiRequestError
          ? managerResult.reason.message
          : "Manager names could not be loaded.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const managerNameById = useMemo(
    () => new Map(managers.map((manager) => [manager._id, manager.businessName])),
    [managers],
  );
  const openIssues = useMemo(
    () => bookings.filter((booking) => booking.reportedIssue?.status === "OPEN"),
    [bookings],
  );
  const flaggedBookings = useMemo(
    () => bookings.filter((booking) => booking.isFlaggedFraudulent),
    [bookings],
  );
  const paidTotal = useMemo(
    () => bookings.filter((booking) => booking.paymentStatus === "PAID").reduce((sum, booking) => sum + booking.totalAmount, 0),
    [bookings],
  );
  const pageView = paginate(bookings, page);

  function replaceBooking(updated: BookingRecord) {
    setBookings((current) => current.map((booking) => booking._id === updated._id ? updated : booking));
  }

  function clearFilters() {
    setSearchInput("");
    setCustomerSearch("");
    setManagerId("");
    setEventDate("");
    setPaymentStatus("");
    setBookingStatus("");
    setIssueStatus("");
    setFraudulent("");
    setPage(1);
  }

  function openFraudDialog(booking: BookingRecord) {
    setFraudBooking(booking);
    setFraudReason(booking.isFlaggedFraudulent ? booking.fraudReason ?? "" : "");
    setAdminNote(booking.adminNote ?? "");
    setCancelFraudulentBooking(false);
  }

  async function confirmIssueAction() {
    if (!issueAction) return;
    setBusyId(issueAction.booking._id);
    try {
      const updated = await handleBookingIssue(issueAction.booking._id, issueAction.status, issueNote.trim() || undefined);
      replaceBooking(updated);
      setIssueAction(null);
      setIssueNote("");
      toast.success(issueAction.status === "RESOLVED" ? "Issue marked resolved" : "Issue dismissed", { description: updated.bookingNumber });
    } catch (requestError) {
      toast.error("Could not handle issue", {
        description: requestError instanceof ApiRequestError ? requestError.message : "Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function confirmFraudReview() {
    if (!fraudBooking) return;
    const flagging = !fraudBooking.isFlaggedFraudulent;
    if (flagging && !fraudReason.trim()) {
      toast.error("Fraud reason is required", { description: "Add a reason before flagging this booking." });
      return;
    }
    setBusyId(fraudBooking._id);
    try {
      const updated = await reviewBookingAsAdmin(fraudBooking._id, {
        isFlaggedFraudulent: flagging,
        fraudReason: flagging ? fraudReason.trim() : undefined,
        adminNote: adminNote.trim() || undefined,
        cancelBooking: flagging ? cancelFraudulentBooking : undefined,
      });
      replaceBooking(updated);
      setFraudBooking(null);
      toast.success(flagging ? "Booking flagged for fraud review" : "Fraud flag removed", { description: updated.bookingNumber });
    } catch (requestError) {
      toast.error("Could not update fraud review", {
        description: requestError instanceof ApiRequestError ? requestError.message : "Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="All bookings"
        description="View every platform booking, review payment and booking status, handle reported issues, and manage fraudulent activity."
        action={<Button type="button" variant="outline" onClick={() => void loadBookings(true)} disabled={loading || refreshing}><RefreshCw className={refreshing ? "animate-spin" : ""} /> Refresh</Button>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Bookings shown" value={bookings.length} icon={CalendarDays} />
        <StatCard label="Open reported issues" value={openIssues.length} icon={ShieldAlert} />
        <StatCard label="Flagged fraudulent" value={flaggedBookings.length} icon={Flag} />
        <StatCard label="Paid booking total" value={taka(paidTotal)} icon={Users} hint="Paid bookings in the current result" />
      </div>

      {!!openIssues.length && (
        <Card className="border-danger/40">
          <CardTitle>Reported issues ({openIssues.length})</CardTitle>
          <ul className="divide-y text-sm">
            {openIssues.map((booking) => (
              <li key={booking._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="min-w-0">
                  <strong>{booking.bookingNumber}</strong> · {booking.contactInformation.name}: <span className="text-muted-foreground">{booking.reportedIssue?.description}</span>
                </span>
                <Button asChild size="sm" variant="outline"><Link href={`/booking/${booking._id}`}>Review</Link></Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="min-w-0">
        <div className="mb-4 flex flex-wrap gap-3">
          <SearchInput
            value={searchInput}
            onChange={(value) => { setSearchInput(value); setPage(1); }}
            placeholder="Search by customer name"
            aria-label="Search bookings by customer name"
            className="basis-64"
          />
          <NativeSelect aria-label="Filter by catering manager" className="w-auto" value={managerId} onChange={(event) => { setManagerId(event.target.value); setPage(1); }}>
            <option value="">All managers</option>
            {managers.map((manager) => <option key={manager._id} value={manager._id}>{manager.businessName}</option>)}
          </NativeSelect>
          <Input type="date" aria-label="Filter by event date" className="w-auto" value={eventDate} onChange={(event) => { setEventDate(event.target.value); setPage(1); }} />
          <NativeSelect aria-label="Filter by payment status" className="w-auto" value={paymentStatus} onChange={(event) => { setPaymentStatus(event.target.value as BookingPaymentStatus | ""); setPage(1); }}>
            {PAYMENT_STATUSES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </NativeSelect>
          <NativeSelect aria-label="Filter by booking status" className="w-auto" value={bookingStatus} onChange={(event) => { setBookingStatus(event.target.value as BookingStatus | ""); setPage(1); }}>
            {BOOKING_STATUSES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </NativeSelect>
          <NativeSelect aria-label="Filter by reported issue status" className="w-auto" value={issueStatus} onChange={(event) => { setIssueStatus(event.target.value as BookingIssueStatus | ""); setPage(1); }}>
            {ISSUE_STATUSES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </NativeSelect>
          <NativeSelect aria-label="Filter by fraud review" className="w-auto" value={fraudulent} onChange={(event) => { setFraudulent(event.target.value as "" | "true" | "false"); setPage(1); }}>
            <option value="">Any fraud review</option>
            <option value="true">Fraud flagged only</option>
            <option value="false">Not fraud flagged</option>
          </NativeSelect>
          <Button type="button" variant="ghost" onClick={clearFilters}>Clear filters</Button>
        </div>

        {managerError && <p className="mb-3 text-xs text-muted-foreground">Manager names unavailable: {managerError}</p>}
        {error && <p role="alert" className="mb-4 rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}

        {loading ? (
          <div className="space-y-3 py-2" aria-busy="true">
            <Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" />
          </div>
        ) : error ? (
          <EmptyState title="Bookings could not be loaded" text="Retry to load all platform bookings." action={<Button type="button" variant="outline" onClick={() => void loadBookings()}>Try again</Button>} />
        ) : !bookings.length ? (
          <EmptyState title="No bookings found" text="Try another customer name or widen the filters." action={<Button type="button" variant="outline" onClick={clearFilters}>Clear filters</Button>} />
        ) : (
          <>
            <p className="mb-3 text-xs text-muted-foreground" aria-live="polite">{bookings.length} {bookings.length === 1 ? "booking" : "bookings"}</p>

            <div className="grid grid-cols-1 gap-4 md:hidden" aria-label="Bookings">
              {pageView.rows.map((booking) => (
                <MobileBookingCard
                  key={booking._id}
                  booking={booking}
                  managerName={managerNameById.get(booking.managerId) ?? booking.managerId}
                  busy={busyId === booking._id}
                  onResolveIssue={() => { setIssueAction({ booking, status: "RESOLVED" }); setIssueNote(""); }}
                  onDismissIssue={() => { setIssueAction({ booking, status: "DISMISSED" }); setIssueNote(""); }}
                  onFraudReview={() => openFraudDialog(booking)}
                />
              ))}
            </div>

            <div className="hidden md:block">
            <Table>
              <thead>
                <tr>
                  <th>Booking / Package</th>
                  <th>Customer</th>
                  <th>Manager</th>
                  <th>Event</th>
                  <th>Guests</th>
                  <th>Total</th>
                  <th>Booking status</th>
                  <th>Payment status</th>
                  <th>Review</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageView.rows.map((booking) => (
                  <tr key={booking._id}>
                    <td className="min-w-44">
                      <div className="flex items-center gap-3">
                        <span className="relative size-11 shrink-0 overflow-hidden rounded-lg border bg-muted"><SafeImage src={booking.packageSnapshot.images?.[0] ?? ""} alt="" sizes="44px" /></span>
                        <span className="min-w-0 font-medium">{booking.packageSnapshot.name}<span className="block truncate text-xs font-normal text-muted-foreground">{booking.bookingNumber}</span></span>
                      </div>
                    </td>
                    <td className="min-w-40"><span className="font-medium">{booking.contactInformation.name}</span><span className="block text-xs text-muted-foreground">{booking.contactInformation.phone}{booking.contactInformation.email ? ` · ${booking.contactInformation.email}` : ""}</span></td>
                    <td className="min-w-36">{managerNameById.get(booking.managerId) ?? booking.managerId}</td>
                    <td className="min-w-44">{booking.eventType}<span className="flex items-center gap-1 text-xs text-muted-foreground"><CalendarDays className="size-3.5" />{day(booking.eventDate)} · {timeRange(booking.eventTime, booking.eventEndTime)}</span><span className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3.5" />{booking.eventLocation}</span></td>
                    <td className="whitespace-nowrap tabular-nums">{booking.guestCount}</td>
                    <td className="whitespace-nowrap tabular-nums font-medium">{taka(booking.totalAmount)}</td>
                    <td><StatusBadge status={booking.bookingStatus.toLowerCase()} /></td>
                    <td><StatusBadge status={booking.paymentStatus.toLowerCase()} /></td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        <IssueBadge booking={booking} />
                        <FraudBadge booking={booking} />
                      </div>
                    </td>
                    <td>
                      <div className="flex min-w-52 flex-wrap gap-1.5">
                        <Button asChild size="sm" variant="outline"><Link href={`/booking/${booking._id}`}>Details</Link></Button>
                        {booking.reportedIssue?.status === "OPEN" && <>
                          <Button type="button" size="sm" variant="outline" disabled={busyId === booking._id} onClick={() => { setIssueAction({ booking, status: "RESOLVED" }); setIssueNote(""); }}>Resolve issue</Button>
                          <Button type="button" size="sm" variant="ghost" disabled={busyId === booking._id} onClick={() => { setIssueAction({ booking, status: "DISMISSED" }); setIssueNote(""); }}>Dismiss</Button>
                        </>}
                        <Button type="button" size="sm" variant="ghost" disabled={busyId === booking._id} onClick={() => openFraudDialog(booking)}>
                          {booking.isFlaggedFraudulent ? "Clear fraud flag" : "Flag fraud"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            </div>
            <Pagination page={pageView.page} pages={pageView.pages} onPage={setPage} />
          </>
        )}
      </Card>

      <Dialog open={!!issueAction} onOpenChange={(open: boolean) => { if (!open && !busyId) setIssueAction(null); }}>
        {issueAction && (
          <DialogContent
            title={issueAction.status === "RESOLVED" ? "Resolve reported issue?" : "Dismiss reported issue?"}
            description={`${issueAction.booking.bookingNumber} · ${issueAction.booking.contactInformation.name}`}
            className="max-w-md"
          >
            <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">{issueAction.booking.reportedIssue?.description}</p>
            <label className="mt-4 block space-y-1.5 text-sm font-medium">
              Handling note (optional)
              <Textarea value={issueNote} onChange={(event) => setIssueNote(event.target.value)} maxLength={1000} placeholder="Record what was checked or decided…" />
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={!!busyId} onClick={() => setIssueAction(null)}>Go back</Button>
              <Button type="button" disabled={!!busyId} onClick={() => void confirmIssueAction()}>{busyId ? "Updating…" : issueAction.status === "RESOLVED" ? "Mark resolved" : "Dismiss issue"}</Button>
            </div>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={!!fraudBooking} onOpenChange={(open: boolean) => { if (!open && !busyId) setFraudBooking(null); }}>
        {fraudBooking && (
          <DialogContent
            title={fraudBooking.isFlaggedFraudulent ? "Clear fraud flag?" : "Flag booking as fraudulent?"}
            description={`${fraudBooking.bookingNumber} · ${fraudBooking.contactInformation.name} · ${fraudBooking.packageSnapshot.name}`}
            className="max-w-lg"
          >
            <div className="space-y-4">
              {!fraudBooking.isFlaggedFraudulent && (
                <>
                  <label className="block space-y-1.5 text-sm font-medium">
                    Fraud reason
                    <Textarea value={fraudReason} onChange={(event) => setFraudReason(event.target.value)} maxLength={1000} placeholder="Why is this booking inappropriate or fraudulent?" />
                  </label>
                  {["PENDING", "CONFIRMED", "PREPARATION", "IN_PROGRESS"].includes(fraudBooking.bookingStatus) && (
                    <label className="flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-sm">
                      <Switch checked={cancelFraudulentBooking} onCheckedChange={setCancelFraudulentBooking} aria-label="Cancel this fraudulent booking" />
                      Cancel this active booking during the fraud review
                    </label>
                  )}
                </>
              )}
              <label className="block space-y-1.5 text-sm font-medium">
                Admin note (optional)
                <Textarea value={adminNote} onChange={(event) => setAdminNote(event.target.value)} maxLength={1000} placeholder="Internal admin note…" />
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={!!busyId} onClick={() => setFraudBooking(null)}>Go back</Button>
              <Button type="button" variant={fraudBooking.isFlaggedFraudulent ? "outline" : "destructive"} disabled={!!busyId} onClick={() => void confirmFraudReview()}>
                {busyId ? "Updating…" : fraudBooking.isFlaggedFraudulent ? "Clear fraud flag" : cancelFraudulentBooking ? "Flag and cancel booking" : "Flag as fraudulent"}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
