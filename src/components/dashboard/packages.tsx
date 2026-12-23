"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { PackageForm } from "@/components/forms/package-form";
import { ConfirmDialog, EmptyState, PageHeader, Pagination, SearchInput, StatusBadge } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, Table } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { NativeSelect } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { taka } from "@/lib/formatters";
import { paginate } from "./tables";

/** Shared listing. Managers see their own packages and control availability; admins see all and control visibility. */
export function PackageAdmin({ role }: { role: "manager" | "admin" }) {
  const { user, packages, categories, businesses, bookings, savePackage, deletePackage } = useStore();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [state, setState] = useState("");
  const [page, setPage] = useState(1);
  const admin = role === "admin";
  const flag = admin ? "visible" : "available";
  const list = packages.filter((p) =>
    (admin || p.managerId === user!.id) &&
    p.name.toLowerCase().includes(search.toLowerCase()) &&
    (!category || p.categoryId === category) &&
    (!state || p[flag] === (state === "on")),
  );
  const view = paginate(list, page);
  const busy = (id: string) => bookings.some((b) => b.packageId === id && ["pending", "confirmed", "preparation", "in_progress"].includes(b.status));
  const create = !admin && <Button asChild><Link href="/dashboard/manager/packages/create"><Plus /> Create package</Link></Button>;

  return (
    <>
      <PageHeader title={admin ? "All packages" : "Your packages"} description={admin ? "Review, update, hide or remove listings." : "Menus are edited inside each package."} action={create} />
      <Card className="min-w-0">
        <div className="mb-4 flex flex-wrap gap-3">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search packages" className="basis-56" />
          <NativeSelect aria-label="Category" className="w-auto" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
            <option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </NativeSelect>
          <NativeSelect aria-label={admin ? "Visibility" : "Availability"} className="w-auto" value={state} onChange={(e) => { setState(e.target.value); setPage(1); }}>
            <option value="">{admin ? "Any visibility" : "Any availability"}</option><option value="on">{admin ? "Visible" : "Available"}</option><option value="off">{admin ? "Hidden" : "Unavailable"}</option>
          </NativeSelect>
        </div>
        {!list.length ? <EmptyState title="No packages found" text="Adjust the filters or add a package." action={create || undefined} /> : (
          <Table>
            <thead><tr><th>Package</th>{admin && <th>Caterer</th>}<th>Price / person</th><th>Min. guests</th><th>Status</th><th>{admin ? "Visibility" : "Availability"}</th><th>Actions</th></tr></thead>
            <tbody>
              {view.rows.map((p) => (
                <tr key={p.id}>
                  <td><div className="flex min-w-52 items-center gap-3"><span className="relative size-12 shrink-0 overflow-hidden rounded-lg"><SafeImage src={p.image} alt="" sizes="48px" /></span><span className="font-medium">{p.name}<span className="block text-xs font-normal text-muted-foreground">{categories.find((c) => c.id === p.categoryId)?.name ?? "Uncategorised"}</span></span></div></td>
                  {admin && <td className="min-w-36">{businesses.find((b) => b.managerId === p.managerId)?.name}</td>}
                  <td>{taka(p.price)}</td><td>{p.minGuests}</td>
                  <td><StatusBadge status={admin ? (p.visible ? "visible" : "hidden") : !p.visible ? "hidden" : p.available ? "available" : "unavailable"} /></td>
                  <td><Switch aria-label={`Toggle ${flag} for ${p.name}`} checked={p[flag]} onCheckedChange={(v: boolean) => { savePackage({ ...p, [flag]: v }); toast.success(`${p.name} is now ${v ? flag : admin ? "hidden" : "unavailable"}`); }} /></td>
                  <td>
                    <div className="flex">
                      <Button asChild size="icon" variant="ghost"><Link href={`/packages/${p.id}`} aria-label={`View ${p.name}`}><Eye /></Link></Button>
                      <Button asChild size="icon" variant="ghost"><Link href={admin ? `/dashboard/admin/packages?edit=${p.id}` : `/dashboard/manager/packages/${p.id}/edit`} aria-label={`Edit ${p.name}`}><Pencil /></Link></Button>
                      {busy(p.id) ? (
                        <Button size="icon" variant="ghost" aria-label={`Delete ${p.name}`} onClick={() => toast.error("This package has active bookings. Mark it unavailable or hidden instead.")}><Trash2 /></Button>
                      ) : (
                        <ConfirmDialog destructive title={`${admin ? "Remove" : "Delete"} ${p.name}?`} description="This permanently removes the package from the demo data." confirmLabel="Delete"
                          trigger={<Button size="icon" variant="ghost" aria-label={`Delete ${p.name}`}><Trash2 /></Button>}
                          onConfirm={() => { deletePackage(p.id); toast.success("Package deleted"); }} />
                      )}
                    </div>
                  </td>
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

export function PackageEditor({ id, role }: { id?: string; role: "manager" | "admin" }) {
  const { user, packages } = useStore();
  const back = `/dashboard/${role}/packages`;
  const pkg = id ? packages.find((p) => p.id === id) : undefined;
  if (id && (!pkg || (role === "manager" && pkg.managerId !== user!.id)))
    return <EmptyState title="Package not found" text="It does not exist or belongs to another caterer." action={<Button asChild><Link href={back}>Back to packages</Link></Button>} />;
  return (
    <>
      <PageHeader title={pkg ? `Edit ${pkg.name}` : "Create package"} description="Package details and its menu are saved together." />
      <PackageForm key={id} initial={pkg} managerId={pkg?.managerId ?? user!.id} returnTo={back} />
    </>
  );
}
