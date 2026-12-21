"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Info, MapPin, Phone, RefreshCw, Users } from "lucide-react";
import { EmptyState } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { Tabs } from "@/components/ui/controls";
import {
  ApiRequestError,
  getCateringPackageBySlug,
  getCateringPackages,
  type CateringPackage,
  type CateringPackageDetails,
} from "@/lib/api";
import { taka } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { WishButton } from "./package-card";

const MENU_CATEGORY_LABELS: Record<string, string> = {
  APPETIZER: "Appetizer",
  MAIN_COURSE: "Main Course",
  DESSERT: "Dessert",
  BEVERAGE: "Beverage",
};

export function PackageDetail({ slug }: { slug: string }) {
  const [pkg, setPackage] = useState<CateringPackageDetails | null>(null);
  const [related, setRelated] = useState<CateringPackage[]>([]);
  const [shot, setShot] = useState(0);
  const [tab, setTab] = useState("All");
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);

    try {
      const details = await getCateringPackageBySlug(slug);
      setPackage(details);
      setShot(0);
      setTab("All");

      try {
        const packages = await getCateringPackages();
        const categoryId = typeof details.categoryId === "string"
          ? details.categoryId
          : details.categoryId._id;
        setRelated(
          packages
            .filter((item) =>
              item._id !== details._id &&
              item.categoryId === categoryId &&
              item.status === "PUBLISHED" &&
              item.availabilityStatus !== "UNAVAILABLE",
            )
            .slice(0, 3),
        );
      } catch {
        setRelated([]);
      }
    } catch (err) {
      setPackage(null);
      setRelated([]);
      if (err instanceof ApiRequestError && err.status === 404) {
        setNotFound(true);
      } else {
        setError(
          err instanceof ApiRequestError
            ? err.message
            : "Unable to reach the API. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="container-page space-y-5 py-10" aria-busy="true">
        <Skeleton className="h-5 w-48" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.6fr_1fr]">
          <Skeleton className="aspect-[16/10] w-full rounded-3xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="container-page py-20">
        <EmptyState
          title={notFound ? "Package not available" : "Could not load package"}
          text={notFound ? "It may have been removed, hidden, or is no longer available." : error}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {!notFound && (
                <Button type="button" variant="outline" onClick={() => void load()}>
                  <RefreshCw /> Try again
                </Button>
              )}
              <Button asChild>
                <Link href="/packages">Browse packages</Link>
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const menuItems = (pkg.menuItems ?? []).filter(
    (item): item is NonNullable<CateringPackageDetails["menuItems"]>[number] & { _id: string; name: string } =>
      typeof item !== "string" && !!item._id && !!item.name,
  );
  const gallery = pkg.images?.filter(Boolean).length ? pkg.images.filter(Boolean) : [""];
  const category = typeof pkg.categoryId === "string" ? null : pkg.categoryId;
  const business = typeof pkg.managerId === "string" ? null : pkg.managerId;
  const menuCategories = [...new Set(menuItems.map((item) => item.category ?? "OTHER"))];
  const groups = menuCategories.filter((itemCategory) => tab === "All" || tab === itemCategory);
  const canBook = pkg.status === "PUBLISHED" && pkg.availabilityStatus !== "UNAVAILABLE";

  return (
    <div className="container-page py-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
        <Link href="/packages" className="hover:text-foreground">Packages</Link>
        <span aria-hidden="true"> / </span>
        <span className="text-foreground">{pkg.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0">
          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl">
            <SafeImage src={gallery[shot] ?? ""} alt={`${pkg.name}, photo ${shot + 1}`} priority sizes="(max-width: 1024px) 100vw, 62vw" />
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {gallery.map((src, index) => (
                <button
                  key={`${src}-${index}`}
                  type="button"
                  onClick={() => setShot(index)}
                  aria-label={`Show photo ${index + 1}`}
                  aria-pressed={index === shot}
                  className={cn("relative aspect-[4/3] overflow-hidden rounded-xl border-2", index === shot ? "border-gold" : "border-transparent opacity-70 hover:opacity-100")}
                >
                  <SafeImage src={src} alt="" sizes="160px" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="eyebrow">{category?.name ?? "Catering"}</p>
          <h1 className="heading mt-2 text-4xl">{pkg.name}</h1>
          <p className="mt-3 text-muted-foreground">{pkg.description || "A curated catering package for your event."}</p>

          <Card className="mt-6">
            <p>
              <span className="text-3xl font-semibold">{taka(pkg.pricePerPerson)}</span>
              <span className="text-muted-foreground"> / person</span>
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm">
              <Users className="size-4 text-gold-ink" />
              Minimum {pkg.minimumGuests} guests · from {taka(pkg.pricePerPerson * pkg.minimumGuests)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Up to {pkg.maximumGuests} guests · {pkg.estimatedPreparationTime} hours preparation
            </p>
            <div className="mt-5 flex gap-2">
              {canBook ? (
                <Button asChild size="lg" className="flex-1">
                  <Link href={`/packages/${pkg.slug}/book`}>Book This Package</Link>
                </Button>
              ) : (
                <Button size="lg" className="flex-1" disabled>Not open for booking</Button>
              )}
              <WishButton id={pkg._id} className="size-12" />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">No advance payment. You pay after the event is completed.</p>
          </Card>

          {business && (
            <Card className="mt-4 flex gap-4">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-xl">
                <SafeImage src={business.businessLogo ?? ""} alt={business.businessName} sizes="64px" />
              </div>
              <div className="min-w-0 text-sm">
                <h2 className="font-semibold">{business.businessName}</h2>
                {business.businessDescription && <p className="text-muted-foreground">{business.businessDescription}</p>}
                {business.businessAddress && <p className="mt-2 flex items-center gap-1.5"><MapPin className="size-3.5 shrink-0" />{business.businessAddress}</p>}
                {business.businessPhone && <p className="flex items-center gap-1.5"><Phone className="size-3.5 shrink-0" />{business.businessPhone}</p>}
              </div>
            </Card>
          )}
        </div>
      </div>

      <section className="mt-16">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="heading text-3xl">What is on the menu</h2>
          {!!menuCategories.length && (
            <Tabs
              value={tab}
              onChange={setTab}
              tabs={[
                { value: "All", label: "All" },
                ...menuCategories.map((itemCategory) => ({
                  value: itemCategory,
                  label: MENU_CATEGORY_LABELS[itemCategory] ?? itemCategory,
                })),
              ]}
            />
          )}
        </div>
        {!groups.length && <EmptyState title="No menu items" text="This package does not have any menu items listed yet." />}
        {groups.map((itemCategory) => (
          <div key={itemCategory} className="mb-8">
            <h3 className="eyebrow mb-3">{MENU_CATEGORY_LABELS[itemCategory] ?? itemCategory}</h3>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {menuItems.filter((item) => (item.category ?? "OTHER") === itemCategory).map((item) => (
                <li key={item._id} className="flex gap-4 rounded-2xl border bg-card p-3">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-xl">
                    <SafeImage src={item.image ?? ""} alt={item.name} sizes="80px" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium">{item.name}</p>
                    {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {!!pkg.features?.length && (
          <Card className="flex gap-3 bg-cream">
            <Info className="size-5 shrink-0 text-gold-ink" />
            <div>
              <h3 className="font-semibold">Package features</h3>
              <ul className="mt-1 list-inside list-disc text-sm text-muted-foreground">
                {pkg.features.map((feature) => <li key={feature}>{feature}</li>)}
              </ul>
            </div>
          </Card>
        )}
      </section>

      {!!related.length && (
        <section className="mt-16">
          <h2 className="heading mb-6 text-3xl">Related packages</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <article key={item._id} className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                <Link href={`/packages/${item.slug}`} className="relative block aspect-[4/3] overflow-hidden" aria-label={`View details of ${item.name}`}>
                  <SafeImage src={item.images?.[0] ?? ""} alt={item.name} className="transition-transform duration-500 group-hover:scale-105" />
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="heading text-lg">{item.name}</h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{item.description || "Curated catering menu tailored for your event."}</p>
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Users className="size-3.5" />Minimum {item.minimumGuests} guests</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                    <p><span className="text-xl font-semibold">{taka(item.pricePerPerson)}</span><span className="text-sm text-muted-foreground"> / person</span></p>
                    <WishButton id={item._id} />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
