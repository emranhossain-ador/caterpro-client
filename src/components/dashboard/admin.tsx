"use client";

import Link from "next/link";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Banknote, CalendarCheck, CircleCheckBig, Eye, Package, Pencil, Plus, Trash2, UserCog, Users } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { StatusChart, TrendChart } from "@/components/charts/charts";
import { ImageUpload } from "@/components/forms/image-upload";
import { Avatar, ConfirmDialog, EmptyState, Field, PageHeader, Pagination, SearchInput, StatCard, StatusBadge } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Table } from "@/components/ui/card";
import { Switch, Tabs } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { monthlyBookings, monthlyRevenue, revenue, statusCounts, userGrowth } from "@/lib/analytics";
import { day, taka, titleCase } from "@/lib/formatters";
import { uid } from "@/lib/utils";
import { findAccount } from "@/services/user.service";
import type { Category, Role, User } from "@/types";
import { BookingManager, paginate, TransactionTable } from "./tables";

export function AdminOverview() {
  const { users, packages, bookings, transactions } = useStore();
  const activity = [
    ...bookings.map((b) => ({ id: b.id, date: b.createdAt, text: `${b.customerName} requested ${b.packageName}` })),
    ...transactions.map((t) => ({ id: t.id, date: t.date, text: `${titleCase(t.status)} payment of ${taka(t.amount)} for ${t.bookingId}` })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  return (
    <div className="space-y-5">
      <PageHeader title="Platform overview" description="Everything happening on CaterPro." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total Customers" value={users.filter((u) => u.role === "customer").length} icon={Users} />
        <StatCard label="Total Catering Managers" value={users.filter((u) => u.role === "manager").length} icon={UserCog} />
        <StatCard label="Total Catering Packages" value={packages.length} icon={Package} />
        <StatCard label="Total Bookings" value={bookings.length} icon={CalendarCheck} />
        <StatCard label="Completed Events" value={bookings.filter((b) => b.status === "completed").length} icon={CircleCheckBig} />
        <StatCard label="Total Revenue Received" value={taka(revenue(transactions))} icon={Banknote} />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <TrendChart title="Monthly revenue" data={monthlyRevenue(transactions)} />
        <TrendChart title="Booking requests per month" type="bar" data={monthlyBookings(bookings)} />
        <TrendChart title="User growth" data={userGrowth(users)} />
        <StatusChart title="Booking status distribution" data={statusCounts(bookings)} />
      </div>
      <Card>
        <CardTitle>Recent activities</CardTitle>
        <ul className="divide-y text-sm">{activity.map((a) => <li key={a.id} className="flex justify-between gap-3 py-2.5"><span>{a.text}</span><span className="shrink-0 text-muted-foreground">{day(a.date)}</span></li>)}</ul>
      </Card>
      <TransactionTable title="Recent transactions" showManager transactions={[...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)} />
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
      saveBusiness({ managerId: id, name: v.business, description: "New catering partner.", phone: v.phone, address: "Dhaka", image: "" });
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
      saveBusiness({ managerId: u.id, name: `${u.name}'s Catering`, description: "New catering partner.", phone: u.phone, address: u.address ?? "Dhaka", image: "" });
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

function CategoryForm({ category, done }: { category?: Category; done: () => void }) {
  const { saveCategory, categories } = useStore();
  const [f, setF] = useState(category ?? { id: "", name: "", description: "", image: "" });
  const [error, setError] = useState("");
  return (
    <form noValidate className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      const name = f.name.trim();
      if (name.length < 3) return setError("Enter a category name");
      if (categories.some((c) => c.id !== f.id && c.name.toLowerCase() === name.toLowerCase())) return setError("That name already exists");
      saveCategory({ ...f, name, id: f.id || uid("cat") });
      toast.success("Category saved");
      done();
    }}>
      <Field label="Category name" htmlFor="c-name" error={error}><Input id="c-name" value={f.name} aria-invalid={!!error} onChange={(e) => { setF({ ...f, name: e.target.value }); setError(""); }} /></Field>
      <Field label="Description" htmlFor="c-desc"><Textarea id="c-desc" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <ImageUpload label="Image" value={f.image} onChange={(image) => setF((p) => ({ ...p, image }))} />
      <Button type="submit" className="w-full">Save category</Button>
    </form>
  );
}

export function AdminCategories() {
  const { categories, packages, deleteCategory } = useStore();
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  return (
    <>
      <PageHeader title="Categories" description="Used to organise packages." action={<Button onClick={() => setEditing("new")}><Plus /> Create category</Button>} />
      {!categories.length && <EmptyState title="No categories" text="Create the first category." />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {categories.map((c) => {
          const used = packages.filter((p) => p.categoryId === c.id).length;
          const del = <Button variant="ghost" size="sm" onClick={used ? () => toast.error(`${used} packages use this category. Move them first.`) : undefined}><Trash2 /> Delete</Button>;
          return (
            <Card key={c.id} className="overflow-hidden p-0">
              <div className="relative h-36"><SafeImage src={c.image} alt={c.name} /></div>
              <div className="p-4">
                <h2 className="font-semibold">{c.name}</h2>
                <p className="text-sm text-muted-foreground">{c.description}</p>
                <p className="mt-2 text-xs text-gold-ink">{used} packages</p>
                <div className="mt-2 flex gap-1">
                  <Button variant="outline" size="sm" onClick={() => setEditing(c)}><Pencil /> Edit</Button>
                  {used ? del : <ConfirmDialog destructive title={`Delete ${c.name}?`} description="This cannot be undone." confirmLabel="Delete" trigger={del} onConfirm={() => { deleteCategory(c.id); toast.success("Category deleted"); }} />}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
      <Dialog open={!!editing} onOpenChange={(o: boolean) => { if (!o) setEditing(null); }}>
        {editing && <DialogContent title={editing === "new" ? "Create category" : "Edit category"}><CategoryForm category={editing === "new" ? undefined : editing} done={() => setEditing(null)} /></DialogContent>}
      </Dialog>
    </>
  );
}

export function AdminBookings() {
  const { bookings } = useStore();
  const issues = bookings.filter((b) => b.issue);
  return (
    <div className="space-y-5">
      <PageHeader title="All bookings" description="Filter across every caterer." />
      {issues.length > 0 && (
        <Card className="border-danger/40">
          <CardTitle>Reported booking issues ({issues.length})</CardTitle>
          <ul className="divide-y text-sm">{issues.map((b) => <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><strong>{b.id}</strong> · {b.customerName}: {b.issue}</span><Button asChild size="sm" variant="outline"><Link href={`/booking/${b.id}`}>Review</Link></Button></li>)}</ul>
        </Card>
      )}
      <BookingManager audience="admin" bookings={bookings} />
    </div>
  );
}

export function AdminTransactions() {
  const { transactions, businesses } = useStore();
  const [status, setStatus] = useState("all");
  const [manager, setManager] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const list = transactions.filter((t) => (status === "all" || t.status === status) && (!manager || t.managerId === manager) && `${t.id} ${t.customerName}`.toLowerCase().includes(search.toLowerCase()));
  const view = paginate(list, page);
  const total = (s: string) => taka(transactions.filter((t) => t.status === s).reduce((n, t) => n + t.amount, 0));
  return (
    <div className="space-y-5">
      <PageHeader title="Transactions" description="All payment attempts across the platform." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total platform revenue" value={taka(revenue(transactions))} icon={Banknote} />
        <StatCard label="Pending" value={total("pending")} icon={CalendarCheck} />
        <StatCard label="Failed" value={total("failed")} icon={Trash2} />
        <StatCard label="Refunded" value={total("refunded")} icon={CircleCheckBig} />
      </div>
      <TrendChart title="Revenue by month" type="bar" data={monthlyRevenue(transactions)} />
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={status} onChange={(v) => { setStatus(v); setPage(1); }} tabs={["all", "successful", "pending", "failed", "refunded"].map((v) => ({ value: v, label: titleCase(v) }))} />
        <NativeSelect aria-label="Manager" className="w-auto" value={manager} onChange={(e) => { setManager(e.target.value); setPage(1); }}><option value="">All managers</option>{businesses.map((b) => <option key={b.managerId} value={b.managerId}>{b.name}</option>)}</NativeSelect>
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search ID or customer" className="basis-56" />
      </div>
      <TransactionTable showManager transactions={view.rows} />
      <Pagination page={view.page} pages={view.pages} onPage={setPage} />
    </div>
  );
}
