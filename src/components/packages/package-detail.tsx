"use client";

import Link from "next/link";
import { useState } from "react";
import { Info, MapPin, Phone, Users } from "lucide-react";
import { EmptyState } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { Tabs } from "@/components/ui/controls";
import { useStore } from "@/hooks/use-store";
import { FOOD_CATEGORIES } from "@/lib/constants";
import { taka } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { isPublic } from "@/services/package.service";
import { PackageCard, WishButton } from "./package-card";

export function PackageDetail({ id }: { id: string }) {
  const { packages, categories, businesses, user, ready } = useStore();
  const [shot, setShot] = useState(0);
  const [tab, setTab] = useState("All");
  const pkg = packages.find((p) => p.id === id);
  // Owners and admins may preview packages that are hidden from the public.
  const allowed = pkg && (isPublic(pkg) || user?.role === "admin" || user?.id === pkg.managerId);

  if (!ready && !allowed) return <div className="container-page py-10"><Skeleton className="h-96" /></div>;
  if (!pkg || !allowed)
    return <div className="container-page py-20"><EmptyState title="Package not available" text="It may have been removed or hidden." action={<Button asChild><Link href="/packages">Browse packages</Link></Button>} /></div>;

  const business = businesses.find((b) => b.managerId === pkg.managerId);
  const gallery = pkg.gallery.length ? pkg.gallery : [pkg.image];
  const groups = FOOD_CATEGORIES.filter((c) => (tab === "All" || tab === c) && pkg.menu.some((m) => m.category === c));
  const related = packages.filter((p) => isPublic(p) && p.id !== pkg.id)
    .sort((a, b) => Number(b.categoryId === pkg.categoryId) - Number(a.categoryId === pkg.categoryId)).slice(0, 3);

  return (
    <div className="container-page py-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground"><Link href="/packages" className="hover:text-foreground">Packages</Link> / <span className="text-foreground">{pkg.name}</span></nav>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0">
          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl"><SafeImage src={gallery[shot] ?? pkg.image} alt={`${pkg.name}, photo ${shot + 1}`} priority sizes="(max-width: 1024px) 100vw, 62vw" /></div>
          <div className="mt-3 grid grid-cols-4 gap-3">
            {gallery.map((src, i) => (
              <button key={i} type="button" onClick={() => setShot(i)} aria-label={`Show photo ${i + 1}`} aria-pressed={i === shot}
                className={cn("relative aspect-[4/3] overflow-hidden rounded-xl border-2", i === shot ? "border-gold" : "border-transparent opacity-70 hover:opacity-100")}>
                <SafeImage src={src} alt="" sizes="160px" />
              </button>
            ))}
          </div>
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="eyebrow">{categories.find((c) => c.id === pkg.categoryId)?.name}</p>
          <h1 className="heading mt-2 text-4xl">{pkg.name}</h1>
          <p className="mt-3 text-muted-foreground">{pkg.description}</p>
          <Card className="mt-6">
            <p><span className="text-3xl font-semibold">{taka(pkg.price)}</span> <span className="text-muted-foreground">/ person</span></p>
            <p className="mt-2 flex items-center gap-2 text-sm"><Users className="size-4 text-gold-ink" />Minimum {pkg.minGuests} guests · from {taka(pkg.price * pkg.minGuests)}</p>
            <div className="mt-5 flex gap-2">
              {pkg.available && pkg.visible
                ? <Button asChild size="lg" className="flex-1"><Link href={`/packages/${pkg.id}/book`}>Book This Package</Link></Button>
                : <Button size="lg" className="flex-1" disabled>Not open for booking</Button>}
              <WishButton id={pkg.id} className="size-12" />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">No advance payment. You pay after the event is completed.</p>
          </Card>
          {business && (
            <Card className="mt-4 flex gap-4">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-xl"><SafeImage src={business.image} alt={business.name} sizes="64px" /></div>
              <div className="min-w-0 text-sm"><h2 className="font-semibold">{business.name}</h2><p className="text-muted-foreground">{business.description}</p>
                <p className="mt-2 flex items-center gap-1.5"><MapPin className="size-3.5" />{business.address}</p><p className="flex items-center gap-1.5"><Phone className="size-3.5" />{business.phone}</p></div>
            </Card>
          )}
        </div>
      </div>

      <section className="mt-16">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="heading text-3xl">What is on the menu</h2>
          <Tabs value={tab} onChange={setTab} tabs={["All", ...FOOD_CATEGORIES].map((v) => ({ value: v, label: v }))} />
        </div>
        {!groups.length && <EmptyState title="Nothing in this course" text="This package has no items in the selected food category." />}
        {groups.map((cat) => (
          <div key={cat} className="mb-8">
            <h3 className="eyebrow mb-3">{cat}</h3>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pkg.menu.filter((m) => m.category === cat).map((m) => (
                <li key={m.id} className="flex gap-4 rounded-2xl border bg-card p-3">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-xl"><SafeImage src={m.image} alt={m.name} sizes="80px" /></div>
                  <div className="min-w-0"><p className="font-medium">{m.name}</p><p className="text-sm text-muted-foreground">{m.description}</p></div>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {pkg.info && <Card className="flex gap-3 bg-cream"><Info className="size-5 shrink-0 text-gold-ink" /><div><h3 className="font-semibold">Additional information</h3><p className="text-sm text-muted-foreground">{pkg.info}</p></div></Card>}
      </section>

      <section className="mt-16">
        <h2 className="heading mb-6 text-3xl">Related packages</h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.map((p) => <PackageCard key={p.id} pkg={p} />)}</div>
      </section>
    </div>
  );
}
