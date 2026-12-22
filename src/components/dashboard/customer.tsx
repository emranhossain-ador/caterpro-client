"use client";

import Link from "next/link";
import { CalendarCheck, CalendarClock, CircleCheckBig, Clock, Users, Wallet } from "lucide-react";
import { StatusChart } from "@/components/charts/charts";
import { ProfileForm } from "@/components/forms/profile-forms";
import { PackageCard, WishButton } from "@/components/packages/package-card";
import { EmptyState, PageHeader, StatCard } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Skeleton } from "@/components/ui/card";
import { useStore } from "@/hooks/use-store";
import { revenue, statusCounts, upcoming } from "@/lib/analytics";
import { taka } from "@/lib/formatters";
import { isPublic } from "@/services/package.service";
import { BookingManager, BookingTable, TransactionTable } from "./tables";
import { UpcomingList } from "./upcoming";

/** Rendered inside DashboardShell, which guarantees a signed-in user. */
function useMine() {
  const s = useStore();
  const user = s.user!;
  const bookings = s.bookings.filter((b) => b.customerId === user.id);
  const ids = new Set(bookings.map((b) => b.id));
  return { ...s, user, bookings, transactions: s.transactions.filter((t) => ids.has(t.bookingId)) };
}

export function CustomerOverview() {
  const { user, bookings, transactions } = useMine();
  const count = (status: string) => bookings.filter((b) => b.status === status).length;
  return (
    <div className="space-y-5">
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} description="Here is what is happening with your events." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total Bookings" value={bookings.length} icon={CalendarCheck} />
        <StatCard label="Pending Requests" value={count("pending")} icon={Clock} />
        <StatCard label="Confirmed Bookings" value={count("confirmed")} icon={CalendarClock} />
        <StatCard label="Completed Events" value={count("completed")} icon={CircleCheckBig} />
        <StatCard label="Total Amount Paid" value={taka(revenue(transactions))} icon={Wallet} />
      </div>
      <Card className="flex flex-wrap items-center gap-2">
        <span className="mr-2 font-semibold">Quick actions</span>
        <Button asChild size="sm"><Link href="/dashboard/customer/packages">Book a package</Link></Button>
        <Button asChild size="sm" variant="outline"><Link href="/dashboard/customer/bookings">My bookings</Link></Button>
        <Button asChild size="sm" variant="outline"><Link href="/dashboard/customer/wishlist">Saved packages</Link></Button>
        <Button asChild size="sm" variant="outline"><Link href="/dashboard/customer/profile">Edit profile</Link></Button>
      </Card>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <StatusChart title="Booking status" data={statusCounts(bookings)} />
        <UpcomingList bookings={upcoming(bookings)} />
      </div>
      <Card className="min-w-0"><CardTitle>Recent bookings</CardTitle><BookingTable audience="customer" bookings={[...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)} /></Card>
    </div>
  );
}

export function CustomerBookings() {
  const { bookings } = useMine();
  return <><PageHeader title="My bookings" description="Only pending requests can be cancelled." /><BookingManager audience="customer" bookings={bookings} /></>;
}

export function CustomerPayments() {
  const { transactions, bookings } = useMine();
  const due = bookings.filter((b) => b.status === "completed" && b.paymentStatus === "unpaid");
  return (
    <div className="space-y-5">
      <PageHeader title="Payment history" description={`${taka(revenue(transactions))} paid in total.`} />
      {due.map((b) => (
        <Card key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-gold">
          <p className="text-sm"><strong>{taka(b.total)}</strong> due for {b.packageName} ({b.id})</p>
          <Button asChild size="sm"><Link href={`/payment/${b.id}`}>Pay Now</Link></Button>
        </Card>
      ))}
      <TransactionTable transactions={transactions} />
    </div>
  );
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
  return <><PageHeader title="Profile" description="Your account details." /><ProfileForm user={user} /></>;
}
