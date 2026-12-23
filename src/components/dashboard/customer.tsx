"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck, CalendarClock, CircleCheckBig, Clock, RefreshCw, Users, Wallet } from "lucide-react";
import { StatusChart } from "@/components/charts/charts";
import { AccountProfileView } from "./account-profile-view";
import { PackageCard, WishButton } from "@/components/packages/package-card";
import { EmptyState, PageHeader, StatCard, StatusBadge } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Skeleton, Table } from "@/components/ui/card";
import { useStore } from "@/hooks/use-store";
import { isPublic } from "@/services/package.service";
import { ApiRequestError, getBookingsForCurrentUser, getPaymentsForCurrentUser, type BookingRecord, type PaymentHistoryRecord } from "@/lib/api";
import { day, taka, timeRange } from "@/lib/formatters";
import { CustomerBookingsView } from "./customer-bookings";
import { PaymentHistoryView } from "./payment-history";

/** Rendered inside DashboardShell, which guarantees a signed-in user. */
function useMine() {
  const s = useStore();
  const user = s.user!;
  const bookings = s.bookings.filter((b) => b.customerId === user.id);
  const ids = new Set(bookings.map((b) => b.id));
  return { ...s, user, bookings, transactions: s.transactions.filter((t) => ids.has(t.bookingId)) };
}

export function CustomerOverview() {
  const { user, ready } = useStore();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [payments, setPayments] = useState<PaymentHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [bookingRows, paymentRows] = await Promise.all([
        getBookingsForCurrentUser(),
        getPaymentsForCurrentUser(),
      ]);
      setBookings(bookingRows);
      setPayments(paymentRows);
    } catch (requestError) {
      setError(requestError instanceof ApiRequestError ? requestError.message : "Unable to load your dashboard overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready && user?.role === "customer") void loadOverview();
  }, [loadOverview, ready, user?.id, user?.role]);

  const count = (status: BookingRecord["bookingStatus"]) => bookings.filter((booking) => booking.bookingStatus === status).length;
  const paidTotal = payments.filter((payment) => payment.status === "PAID").reduce((total, payment) => total + payment.amount, 0);
  const chartData = bookings.length ? [
    { label: "Pending", value: count("PENDING") },
    { label: "Confirmed", value: count("CONFIRMED") },
    { label: "Preparation", value: count("PREPARATION") },
    { label: "In progress", value: count("IN_PROGRESS") },
    { label: "Completed", value: count("COMPLETED") },
    { label: "Rejected", value: count("REJECTED") },
    { label: "Cancelled", value: count("CANCELLED") },
  ].filter((item) => item.value > 0) : [];
  const today = new Date().toISOString().slice(0, 10);
  const upcomingBookings = bookings
    .filter((booking) => ["CONFIRMED", "PREPARATION", "IN_PROGRESS"].includes(booking.bookingStatus) && booking.eventDate.slice(0, 10) >= today)
    .sort((a, b) => `${a.eventDate}${a.eventTime}`.localeCompare(`${b.eventDate}${b.eventTime}`))
    .slice(0, 5);
  const recentBookings = [...bookings]
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .slice(0, 5);

  if (!ready || loading) {
    return <div className="space-y-5" aria-busy="true"><Skeleton className="h-12 w-64" /><div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">{Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-28" />)}</div><div className="grid grid-cols-1 gap-5 lg:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div></div>;
  }
  if (!user || user.role !== "customer") return <EmptyState title="Customer account required" text="Sign in as a customer to see your booking overview." />;

  return (
    <div className="space-y-5">
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} description="Here is what is happening with your events." />
      {error && <p role="alert" className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total Bookings" value={bookings.length} icon={CalendarCheck} />
        <StatCard label="Pending Requests" value={count("PENDING")} icon={Clock} />
        <StatCard label="Confirmed Bookings" value={count("CONFIRMED")} icon={CalendarClock} />
        <StatCard label="Completed Events" value={count("COMPLETED")} icon={CircleCheckBig} />
        <StatCard label="Total Amount Paid" value={taka(paidTotal)} icon={Wallet} hint={`${payments.filter((payment) => payment.status === "PAID").length} verified payments`} />
      </div>
      <Card className="flex flex-wrap items-center gap-2">
        <span className="mr-2 font-semibold">Quick actions</span>
        <Button asChild size="sm"><Link href="/dashboard/customer/packages">Book a package</Link></Button>
        <Button asChild size="sm" variant="outline"><Link href="/dashboard/customer/bookings">My bookings</Link></Button>
        <Button asChild size="sm" variant="outline"><Link href="/dashboard/customer/payments">Payment history</Link></Button>
        <Button asChild size="sm" variant="outline"><Link href="/dashboard/customer/wishlist">Saved packages</Link></Button>
        <Button asChild size="sm" variant="outline"><Link href="/dashboard/customer/profile">Edit profile</Link></Button>
      </Card>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <StatusChart title="Booking status" data={chartData} />
        <Card className="min-w-0">
          <CardTitle>Upcoming events</CardTitle>
          {!upcomingBookings.length ? <p className="text-sm text-muted-foreground">No confirmed events coming up.</p> : (
            <ul className="divide-y">
              {upcomingBookings.map((booking) => (
                <li key={booking._id}>
                  <Link href={`/booking/${booking._id}`} className="flex items-center justify-between gap-3 rounded-lg py-3 hover:bg-muted">
                    <span className="min-w-0"><span className="block truncate text-sm font-medium">{booking.packageSnapshot.name}</span><span className="text-xs text-muted-foreground">{day(booking.eventDate)} · {timeRange(booking.eventTime, booking.eventEndTime)} · {booking.guestCount} guests</span></span>
                    <StatusBadge status={booking.bookingStatus.toLowerCase()} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card className="min-w-0">
        <CardTitle>Recent bookings</CardTitle>
        {!recentBookings.length ? <EmptyState title="No bookings yet" text="Explore catering packages and request your first event." action={<Button asChild><Link href="/dashboard/customer/packages">Explore packages</Link></Button>} /> : (
          <Table>
            <thead><tr><th>Package / Booking</th><th>Event date</th><th>Time</th><th>Guests</th><th>Total</th><th>Status</th><th>Payment</th><th>Details</th></tr></thead>
            <tbody>{recentBookings.map((booking) => (
              <tr key={booking._id}>
                <td className="min-w-40 font-medium">{booking.packageSnapshot.name}<span className="block text-xs font-normal text-muted-foreground">{booking.bookingNumber}</span></td>
                <td className="whitespace-nowrap">{day(booking.eventDate)}</td>
                <td className="whitespace-nowrap">{timeRange(booking.eventTime, booking.eventEndTime)}</td>
                <td>{booking.guestCount}</td>
                <td className="whitespace-nowrap">{taka(booking.totalAmount)}</td>
                <td><StatusBadge status={booking.bookingStatus.toLowerCase()} /></td>
                <td><StatusBadge status={booking.paymentStatus.toLowerCase()} /></td>
                <td><Button asChild size="sm" variant="outline"><Link href={`/booking/${booking._id}`}>View</Link></Button></td>
              </tr>
            ))}</tbody>
          </Table>
        )}
      </Card>
      {error && <Button type="button" variant="outline" onClick={() => void loadOverview()}><RefreshCw /> Retry loading overview</Button>}
    </div>
  );
}

export function CustomerBookings() {
  return <CustomerBookingsView />;
}

export function CustomerPayments() {
  return <PaymentHistoryView audience="customer" />;
}

export function Wishlist() {
  const {
    user,
    wishlist,
    packages,
    savedPackages,
    savedPackagesLoading,
    savedPackagesError,
    reloadSavedPackages,
  } = useMine();
  const usesSavedPackageApi = /^[a-f\d]{24}$/i.test(user.id);
  const demoSaved = packages.filter((pkg) => isPublic(pkg) && wishlist[user.id]?.includes(pkg.id));
  const apiSaved = savedPackages.filter(
    (record) => typeof record.packageId === "object" && record.packageId !== null,
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Saved packages" description="Your shortlist for later." />

      {usesSavedPackageApi && savedPackagesLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="space-y-3 rounded-2xl border p-4">
              <Skeleton className="aspect-[4/3] w-full" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      ) : usesSavedPackageApi && savedPackagesError ? (
        <EmptyState
          title="Could not load saved packages"
          text={savedPackagesError}
          action={
            <Button type="button" variant="outline" onClick={() => void reloadSavedPackages(user.id)}>
              Try again
            </Button>
          }
        />
      ) : usesSavedPackageApi ? (
        apiSaved.length ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {apiSaved.map((record) => {
              if (!record.packageId || typeof record.packageId === "string") return null;
              const pkg = record.packageId;
              const categoryName = typeof pkg.categoryId === "string" ? "Catering" : pkg.categoryId.name;
              return (
                <article key={record._id} className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-all hover:-translate-y-1 hover:shadow-xl">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <Link href={`/packages/${pkg.slug}`} aria-label={`View ${pkg.name}`}>
                      <SafeImage src={pkg.images?.[0] ?? ""} alt={pkg.name} className="transition-transform duration-500 group-hover:scale-105" />
                    </Link>
                    <span className="absolute top-3 left-3 rounded-full bg-card/95 px-3 py-1 text-xs font-medium">{categoryName}</span>
                    <WishButton id={pkg._id} className="absolute top-3 right-3" />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="heading text-lg">{pkg.name}</h2>
                    <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{pkg.description || "Curated catering menu tailored for your event."}</p>
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Users className="size-3.5" />Minimum {pkg.minimumGuests} guests</p>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                      <p><span className="text-xl font-semibold">{taka(pkg.pricePerPerson)}</span><span className="text-sm text-muted-foreground"> / person</span></p>
                      <div className="flex gap-2">
                        <Button asChild size="sm" variant="outline"><Link href={`/packages/${pkg.slug}`}>Details</Link></Button>
                        <Button asChild size="sm"><Link href={`/packages/${pkg.slug}/book`}>Book</Link></Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState title="Nothing saved yet" text="Tap the heart on any package to keep it here." action={<Button asChild><Link href="/dashboard/customer/packages">Explore packages</Link></Button>} />
        )
      ) : demoSaved.length ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">{demoSaved.map((pkg) => <PackageCard key={pkg.id} pkg={pkg} />)}</div>
      ) : (
        <EmptyState title="Nothing saved yet" text="Tap the heart on any package to keep it here." action={<Button asChild><Link href="/dashboard/customer/packages">Explore packages</Link></Button>} />
      )}
    </div>
  );
}

export function CustomerProfile() {
  const { user } = useMine();
  return <AccountProfileView user={user} title="Customer profile" description="Update your personal information and account password." />;
}
