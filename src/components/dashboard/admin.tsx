"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { Banknote, CalendarCheck, CircleCheckBig, Eye, Package, Plus, RefreshCw, UserCog, Users } from "lucide-react";
import { toast } from "react-toastify";
import { z } from "zod";
import { StatusChart, TrendChart } from "@/components/charts/charts";
import { Avatar, ConfirmDialog, EmptyState, Field, PageHeader, Pagination, SearchInput, StatCard, StatusBadge } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Skeleton, Table } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input, NativeSelect } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { authClient } from "@/lib/auth-client";
import { ApiRequestError, getAdminBookings, getCateringPackages, getPaymentsForCurrentUser, type BookingRecord, type PaymentHistoryRecord } from "@/lib/api";
import { day, taka, titleCase } from "@/lib/formatters";
import { uid } from "@/lib/utils";
import { findAccount } from "@/services/user.service";
import type { Role, User } from "@/types";
import type { BetterAuthListedUser } from "./managers/types";
import { AdminBookingsView } from "./admin-bookings";
import { BookingManager, paginate, PaymentHistoryTable } from "./tables";
import { PaymentHistoryView } from "./payment-history";

export function AdminOverview() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [packages, setPackages] = useState<Awaited<ReturnType<typeof getCateringPackages>>>([]);
  const [payments, setPayments] = useState<PaymentHistoryRecord[]>([]);
  const [customerCount, setCustomerCount] = useState(0);
  const [managerCount, setManagerCount] = useState(0);
  const [recentUsers, setRecentUsers] = useState<BetterAuthListedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const [bookingRows, packageRows, paymentRows, customersResponse, managersResponse, usersResponse] = await Promise.all([
        getAdminBookings(),
        getCateringPackages(),
        getPaymentsForCurrentUser(),
        authClient.admin.listUsers({ query: {
          limit: 1,
          filterField: "role",
          filterValue: "customer",
          filterOperator: "eq",
        } }),
        authClient.admin.listUsers({ query: {
          limit: 1,
          filterField: "role",
          filterValue: "manager",
          filterOperator: "eq",
        } }),
        authClient.admin.listUsers({ query: { limit: 1000, sortBy: "createdAt", sortDirection: "desc" } }),
      ]);
      if (customersResponse.error) throw new Error(customersResponse.error.message || "Could not count customers.");
      if (managersResponse.error) throw new Error(managersResponse.error.message || "Could not count managers.");
      if (usersResponse.error) throw new Error(usersResponse.error.message || "Could not load user activity.");

      setBookings(bookingRows);
      setPackages(packageRows);
      setPayments(paymentRows);
      setCustomerCount(customersResponse.data?.total ?? 0);
      setManagerCount(managersResponse.data?.total ?? 0);
      setRecentUsers((usersResponse.data?.users ?? []) as BetterAuthListedUser[]);
    } catch (requestError) {
      setError(requestError instanceof ApiRequestError ? requestError.message : requestError instanceof Error ? requestError.message : "Unable to load platform overview.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const monthBuckets = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(new Date().getFullYear(), new Date().getMonth() - (5 - index), 1);
    return { key: format(date, "yyyy-MM"), label: format(date, "MMM") };
  });
  const monthlyRevenueData = monthBuckets.map((month) => ({
    label: month.label,
    value: payments.filter((payment) => payment.status === "PAID" && payment.paidAt?.slice(0, 7) === month.key).reduce((sum, payment) => sum + payment.amount, 0),
  }));
  const monthlyBookingData = monthBuckets.map((month) => ({
    label: month.label,
    value: bookings.filter((booking) => booking.createdAt?.slice(0, 7) === month.key).length,
  }));
  const monthlyUserData = monthBuckets.map((month) => ({
    label: month.label,
    value: recentUsers.filter((user) => user.createdAt && new Date(user.createdAt).toISOString().slice(0, 7) === month.key).length,
  }));
  const bookingStatuses = ["PENDING", "CONFIRMED", "PREPARATION", "IN_PROGRESS", "COMPLETED", "REJECTED", "CANCELLED"] as const;
  const statusData = bookings.length ? bookingStatuses
    .map((status) => ({ label: titleCase(status.toLowerCase()), value: bookings.filter((booking) => booking.bookingStatus === status).length }))
    .filter((item) => item.value > 0) : [];
  const paidPayments = payments.filter((payment) => payment.status === "PAID");
  const recentActivities = [
    ...bookings.map((booking) => ({
      id: `booking-${booking._id}`,
      date: booking.createdAt ?? booking.eventDate,
      text: `${booking.contactInformation.name} requested ${booking.packageSnapshot.name}`,
    })),
    ...payments.map((payment) => ({
      id: `payment-${payment.paymentId}`,
      date: payment.paidAt ?? payment.createdAt ?? "",
      text: `${titleCase(payment.status.toLowerCase())} Stripe payment · ${payment.bookingNumber} · ${taka(payment.amount)}`,
    })),
    ...recentUsers.map((user) => ({
      id: `user-${user.id}`,
      date: user.createdAt ? new Date(user.createdAt).toISOString() : "",
      text: `New ${user.role ?? "user"} account · ${user.name}`,
    })),
  ].filter((item) => item.date).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);

  if (loading) {
    return <div className="space-y-5" aria-busy="true"><Skeleton className="h-12 w-64" /><div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-28" />)}</div><div className="grid grid-cols-1 gap-5 lg:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div></div>;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform overview"
        description="Live user, package, booking, and verified payment activity across CaterPro."
        action={<Button type="button" variant="outline" onClick={() => void loadOverview(true)} disabled={refreshing}><RefreshCw className={refreshing ? "animate-spin" : ""} /> Refresh</Button>}
      />
      {error && <p role="alert" className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">{error}</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total Customers" value={customerCount} icon={Users} />
        <StatCard label="Total Catering Managers" value={managerCount} icon={UserCog} />
        <StatCard label="Total Catering Packages" value={packages.length} icon={Package} />
        <StatCard label="Total Bookings" value={bookings.length} icon={CalendarCheck} />
        <StatCard label="Completed Events" value={bookings.filter((booking) => booking.bookingStatus === "COMPLETED").length} icon={CircleCheckBig} />
        <StatCard label="Total Revenue Received" value={taka(paidPayments.reduce((sum, payment) => sum + payment.amount, 0))} icon={Banknote} hint={`${paidPayments.length} Stripe-confirmed payments`} />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <TrendChart title="Monthly revenue" data={monthlyRevenueData} />
        <TrendChart title="Booking requests per month" type="bar" data={monthlyBookingData} />
        <TrendChart title="New user registrations per month" data={monthlyUserData} />
        <StatusChart title="Booking status distribution" data={statusData} />
      </div>
      <Card>
        <CardTitle>Recent activities</CardTitle>
        {!recentActivities.length ? <p className="text-sm text-muted-foreground">No platform activity to show yet.</p> : (
          <ul className="divide-y text-sm">{recentActivities.map((activity) => <li key={activity.id} className="flex justify-between gap-3 py-2.5"><span>{activity.text}</span><span className="shrink-0 text-muted-foreground">{day(activity.date)}</span></li>)}</ul>
        )}
      </Card>
      <PaymentHistoryTable title="Recent transactions" showManager payments={payments.slice(0, 5)} />
    </div>
  );
}

function UserDetails({ user }: { user: User }) {
  const { packages, bookings, businesses } = useStore();
  const manager = user.role === "manager";
  const business = businesses.find((b) => b.managerId === user.id);
  const theirs = bookings.filter((b) => (manager ? b.managerId : b.customerId) === user.id);
  const pkgs = packages.filter((p) => p.managerId === user.id);
  return (
    <Dialog>
      <DialogTrigger asChild><Button size="icon" variant="ghost" aria-label={`View ${user.name}`}><Eye /></Button></DialogTrigger>
      <DialogContent title={user.name} description={`${user.email} · ${user.phone} · joined ${day(user.joined)}`}>
        {business && <p className="mb-4 text-sm"><strong>{business.name}</strong><br />{business.address} · {business.phone}</p>}
        {manager && (
          <>
            <h3 className="mb-1 text-sm font-semibold">Packages ({pkgs.length})</h3>
            <ul className="mb-4 text-sm">{pkgs.map((p) => <li key={p.id}><Link className="underline" href={`/packages/${p.id}`}>{p.name}</Link></li>)}</ul>
          </>
        )}
        <h3 className="mb-1 text-sm font-semibold">Bookings ({theirs.length})</h3>
        <ul className="space-y-1 text-sm">{theirs.map((b) => <li key={b.id} className="flex justify-between gap-2"><Link className="underline" href={`/booking/${b.id}`}>{b.id} · {b.packageName}</Link><StatusBadge status={b.status} /></li>)}</ul>
      </DialogContent>
    </Dialog>
  );
}

const managerSchema = z.object({
  name: z.string().trim().min(2, "Enter a name"),
  email: z.string().trim().email("Enter a valid email"),
  phone: z.string().regex(/^(\+?88)?01\d{3}-?\d{6}$/, "Enter a Bangladeshi mobile number"),
  business: z.string().trim().min(2, "Enter the business name"),
});

function AddManager({ done }: { done: () => void }) {
  const { users, saveUser, saveBusiness } = useStore();
  const { register, handleSubmit, setError, formState: { errors } } = useForm<z.infer<typeof managerSchema>>({
    resolver: zodResolver(managerSchema), defaultValues: { name: "", email: "", phone: "", business: "" },
  });
  const labels = { name: "Manager name", email: "Email", phone: "Contact number", business: "Business name" };
  return (
    <form noValidate className="space-y-3" onSubmit={handleSubmit((v) => {
      if (findAccount(users, v.email)) return setError("email", { message: "Email already in use. Change that customer's role instead." });
      const id = uid("u");
      saveUser({ id, name: v.name, email: v.email, phone: v.phone, role: "manager", active: true, avatar: "", joined: new Date().toISOString().slice(0, 10) });
      saveBusiness({ managerId: id, name: v.business, email: v.email, description: "New catering partner.", phone: v.phone, address: "Dhaka", image: "" });
      toast.success("Manager authorised");
      done();
    })}>
      {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => <Field key={k} label={labels[k]} htmlFor={k} error={errors[k]?.message}><Input id={k} aria-invalid={!!errors[k]} {...register(k)} /></Field>)}
      <Button type="submit" className="w-full">Authorise manager</Button>
    </form>
  );
}

export function AdminPeople({ role }: { role: "manager" | "customer" }) {
  const { users, businesses, packages, saveUser, saveBusiness, savePackage } = useStore();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const term = search.toLowerCase();
  const list = users.filter((u) => u.role === role && `${u.name} ${u.email}`.toLowerCase().includes(term));
  const view = paginate(list, page);
  const managers = role === "manager";

  function changeRole(u: User, next: Role) {
    saveUser({ ...u, role: next });
    if (next === "manager" && !businesses.some((b) => b.managerId === u.id))
      saveBusiness({ managerId: u.id, name: `${u.name}'s Catering`, email: u.email, description: "New catering partner.", phone: u.phone, address: u.address ?? "Dhaka", image: "" });
    toast.success(`${u.name} is now ${titleCase(next)}`);
  }

  return (
    <>
      <PageHeader title={managers ? "Catering managers" : "Customers"} description={managers ? "Authorise and manage caterer accounts." : "Search accounts and manage roles."}
        action={managers && (
          <Dialog open={adding} onOpenChange={setAdding}>
            <DialogTrigger asChild><Button><Plus /> Add manager</Button></DialogTrigger>
            <DialogContent title="Authorise a catering manager" description="Creates a demo manager account."><AddManager done={() => setAdding(false)} /></DialogContent>
          </Dialog>
        )} />
      <Card className="min-w-0">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name or email" className="mb-4" />
        {!list.length ? <EmptyState title="No accounts found" text="Try another name or email." /> : (
          <Table>
            <thead><tr><th>Name</th>{managers && <th>Business</th>}<th>Joined</th><th>Status</th><th>Active</th>{!managers && <th>Role</th>}<th>Details</th></tr></thead>
            <tbody>
              {view.rows.map((u) => (
                <tr key={u.id}>
                  <td><div className="flex min-w-48 items-center gap-3"><Avatar name={u.name} src={u.avatar} /><span className="font-medium">{u.name}<span className="block text-xs font-normal text-muted-foreground">{u.email}</span></span></div></td>
                  {managers && <td className="min-w-36">{businesses.find((b) => b.managerId === u.id)?.name}</td>}
                  <td className="whitespace-nowrap">{day(u.joined)}</td>
                  <td><StatusBadge status={u.active ? "active" : "inactive"} /></td>
                  <td>
                    <ConfirmDialog title={`${u.active ? "Deactivate" : "Activate"} ${u.name}?`} description={u.active ? managers ? "They will be unable to log in and their packages will be hidden." : "They will be signed out and unable to log in." : "They will be able to log in again."} confirmLabel={u.active ? "Deactivate" : "Activate"} destructive={u.active}
                      trigger={<Switch checked={u.active} aria-label={`Account active: ${u.name}`} />}
                      onConfirm={() => {
                        saveUser({ ...u, active: !u.active });
                        // Hidden listings stay hidden on reactivation until an admin shows them again.
                        if (u.active) packages.filter((p) => p.managerId === u.id).forEach((p) => savePackage({ ...p, visible: false }));
                        toast.success("Account updated");
                      }} />
                  </td>
                  {!managers && <td><RoleSelect user={u} onChange={changeRole} /></td>}
                  <td><UserDetails user={u} /></td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={view.page} pages={view.pages} onPage={setPage} />
      </Card>
    </>
  );
}

function RoleSelect({ user, onChange }: { user: User; onChange: (u: User, r: Role) => void }) {
  const [pending, setPending] = useState<Role | null>(null);
  return (
    <>
      <NativeSelect aria-label={`Role of ${user.name}`} className="w-36" value={user.role} onChange={(e) => setPending(e.target.value as Role)}>
        <option value="customer">Customer</option><option value="manager">Catering Manager</option><option value="admin">Admin</option>
      </NativeSelect>
      <Dialog open={!!pending} onOpenChange={(o: boolean) => { if (!o) setPending(null); }}>
        {pending && (
          <DialogContent title="Change role?" description={`${user.name} will become ${titleCase(pending)}.`}>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPending(null)}>Go back</Button>
              <Button onClick={() => { onChange(user, pending); setPending(null); }}>Change role</Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

export function AdminBookings() {
  return <AdminBookingsView />;
}

export function AdminTransactions() {
  return <PaymentHistoryView audience="admin" />;
}
