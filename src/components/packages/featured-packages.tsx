"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Users } from "lucide-react";
import { EmptyState } from "@/components/shared/common";
import { Reveal } from "@/components/shared/motion";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import {
  ApiRequestError,
  getCategories,
  getCateringPackages,
  type Category,
  type CateringPackage,
} from "@/lib/api";
import { taka } from "@/lib/formatters";
import { WishButton } from "./package-card";

function FeaturedPackagesSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading featured catering packages"
    >
      {Array.from({ length: 3 }, (_, i) => (
        <div
          key={i}
          className="flex flex-col overflow-hidden rounded-2xl border bg-card"
        >
          <Skeleton className="aspect-4/3 w-full rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <div className="flex items-center justify-between pt-3">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function FeaturedPackages() {
  const [packages, setPackages] = useState<CateringPackage[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadFeatured = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [allPackages, allCategories] = await Promise.all([
        getCateringPackages(),
        getCategories(),
      ]);

      const featured = allPackages.filter(
        (pkg) =>
          pkg.isFeatured === true &&
          pkg.status === "PUBLISHED" &&
          pkg.availabilityStatus !== "UNAVAILABLE",
      );

      setPackages(featured);
      setCategories(allCategories);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Unable to load featured catering packages.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeatured();
  }, [loadFeatured]);

  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c._id, c.name])),
    [categories],
  );

  if (loading) {
    return <FeaturedPackagesSkeleton />;
  }

  if (error) {
    return (
      <EmptyState
        title="Could not load featured packages"
        text={error}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button type="button" variant="outline" onClick={() => void loadFeatured()}>
              <RefreshCw />
              Try again
            </Button>
            <Button asChild>
              <Link href="/packages">All Catering Packages</Link>
            </Button>
          </div>
        }
      />
    );
  }

  if (!packages.length) {
    return (
      <EmptyState
        title="No featured packages available"
        text="Featured catering packages will appear here once published. Explore our full catalog in the meantime."
        action={
          <Button asChild>
            <Link href="/packages">Explore All Catering Packages</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {packages.slice(0, 6).map((pkg, i) => {
        const categoryName = categoryNameById.get(pkg.categoryId) ?? "Catering";

        return (
          <Reveal key={pkg._id} delay={i * 0.1}>
            <article className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
              <div className="relative aspect-[4/3] overflow-hidden">
                <SafeImage
                  src={pkg.images?.[0] ?? ""}
                  alt={pkg.name}
                  className="transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute top-3 left-3 rounded-full bg-card/95 px-3 py-1 text-xs font-medium">
                  {categoryName}
                </span>
                <WishButton id={pkg._id} className="absolute top-3 right-3" />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="heading text-lg">{pkg.name}</h3>
                <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                  {pkg.description || "Curated catering menu tailored for your event."}
                </p>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Users className="size-3.5" />
                  Minimum {pkg.minimumGuests} guests
                </p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                  <p>
                    <span className="text-xl font-semibold">
                      {taka(pkg.pricePerPerson)}
                    </span>
                    <span className="text-sm text-muted-foreground"> / person</span>
                  </p>
                  <Button asChild size="sm">
                    <Link
                      href={`/packages/${pkg.slug}`}
                      aria-label={`View details of ${pkg.name}`}
                    >
                      View Details
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          </Reveal>
        );
      })}
    </div>
  );
}
