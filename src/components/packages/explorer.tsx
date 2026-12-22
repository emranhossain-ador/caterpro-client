"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { RefreshCw, Users } from "lucide-react";
import { EmptyState, Pagination, SearchInput } from "@/components/shared/common";
import { Reveal } from "@/components/shared/motion";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/input";
import { taka } from "@/lib/formatters";
import type {
  Category,
  PublicCateringPackage,
  PublicCateringPackageFilters,
  PublicCateringPackagesResult,
} from "@/lib/api";
import { WishButton } from "./package-card";

const PRICE_RANGES = [
  { value: "", label: "Any price range", min: undefined, max: undefined },
  { value: "0-499", label: "Under ৳500", min: 0, max: 499 },
  { value: "500-999", label: "৳500–৳999", min: 500, max: 999 },
  { value: "1000-1499", label: "৳1,000–৳1,499", min: 1000, max: 1499 },
  { value: "1500-2999", label: "৳1,500–৳2,999", min: 1500, max: 2999 },
  { value: "3000-", label: "৳3,000 and above", min: 3000, max: undefined },
];

interface PackageExplorerProps {
  filters: PublicCateringPackageFilters;
  categorySlug: string;
  categories: Category[];
  results: PublicCateringPackagesResult;
  error?: string;
}

function packageCategoryName(pkg: PublicCateringPackage, categories: Category[]) {
  if (typeof pkg.categoryId !== "string") return pkg.categoryId.name;
  return categories.find((category) => category._id === pkg.categoryId)?.name ?? "Catering";
}

function PublicPackageCard({ pkg, categories }: { pkg: PublicCateringPackage; categories: Category[] }) {
  const categoryName = packageCategoryName(pkg, categories);

  return (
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
        <h2 className="heading text-lg">{pkg.name}</h2>
        <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
          {pkg.description || "Curated catering menu tailored for your event."}
        </p>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Users className="size-3.5" /> Minimum {pkg.minimumGuests} guests
        </p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
          <p>
            <span className="text-xl font-semibold">{taka(pkg.pricePerPerson)}</span>
            <span className="text-sm text-muted-foreground"> / person</span>
          </p>
          <Button asChild size="sm">
            <Link href={`/packages/${pkg.slug}`} aria-label={`View details of ${pkg.name}`}>
              View Details
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

export function PackageExplorer({ filters, categorySlug, categories, results, error = "" }: PackageExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [searchText, setSearchText] = useState(filters.search ?? "");
  const [searchDirty, setSearchDirty] = useState(false);

  useEffect(() => {
    setSearchText(filters.search ?? "");
    setSearchDirty(false);
  }, [filters.search]);

  const updateUrl = useCallback((patch: Partial<PublicCateringPackageFilters>, resetPage = true) => {
    const next = {
      ...filters,
      ...patch,
      page: resetPage ? 1 : patch.page ?? filters.page ?? 1,
    };
    const query = new URLSearchParams();
    if (next.search?.trim()) query.set("search", next.search.trim());
    if (next.categoryId) {
      const selectedCategory = categories.find((category) => category._id === next.categoryId);
      const slug = selectedCategory?.slug ?? categorySlug;
      if (slug) query.set("category", slug);
    }
    if (next.minPrice !== undefined) query.set("minPrice", String(next.minPrice));
    if (next.maxPrice !== undefined) query.set("maxPrice", String(next.maxPrice));
    if (next.sort) query.set("sort", next.sort);
    if (next.page && next.page > 1) query.set("page", String(next.page));

    const queryString = query.toString();
    const href = queryString ? `${pathname}?${queryString}` : pathname;
    startTransition(() => router.replace(href, { scroll: false }));
  }, [categories, categorySlug, filters, pathname, router]);

  useEffect(() => {
    if (!searchDirty) return;
    if (searchText.trim() === (filters.search ?? "").trim()) {
      setSearchDirty(false);
      return;
    }
    const timer = window.setTimeout(() => updateUrl({ search: searchText }), 350);
    return () => window.clearTimeout(timer);
  }, [filters.search, searchDirty, searchText, updateUrl]);

  const currentPriceRange = PRICE_RANGES.find((range) =>
    (range.min ?? undefined) === (filters.minPrice ?? undefined) &&
    (range.max ?? undefined) === (filters.maxPrice ?? undefined),
  )?.value ?? "custom";
  const clearFilters = () => {
    setSearchText("");
    setSearchDirty(false);
    startTransition(() => router.replace(pathname, { scroll: false }));
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1.2fr_1fr_auto]">
        <SearchInput
          value={searchText}
          onChange={(value) => {
            setSearchText(value);
            setSearchDirty(true);
          }}
          placeholder="Search packages by name"
        />
        <NativeSelect
          aria-label="Filter by catering category"
          value={filters.categoryId ?? ""}
          onChange={(event) => updateUrl({ categoryId: event.target.value })}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>{category.name}</option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Filter by price range"
          value={currentPriceRange}
          onChange={(event) => {
            const range = PRICE_RANGES.find((item) => item.value === event.target.value);
            updateUrl({ minPrice: range?.min, maxPrice: range?.max });
          }}
        >
          {currentPriceRange === "custom" && <option value="custom" disabled>Custom price range</option>}
          {PRICE_RANGES.map((range) => <option key={range.value} value={range.value}>{range.label}</option>)}
        </NativeSelect>
        <NativeSelect
          aria-label="Sort packages by price"
          value={filters.sort ?? ""}
          onChange={(event) => updateUrl({ sort: (event.target.value || undefined) as "asc" | "desc" | undefined })}
        >
          <option value="">Recommended</option>
          <option value="asc">Price: Low to High</option>
          <option value="desc">Price: High to Low</option>
        </NativeSelect>
        <Button type="button" variant="outline" onClick={clearFilters}>
          Clear filters
        </Button>
      </div>

      <p className="my-5 text-sm text-muted-foreground" aria-live="polite">
        {results.total} {results.total === 1 ? "package" : "packages"} found
      </p>

      {error ? (
        <EmptyState
          title="Could not load packages"
          text={error}
          action={
            <Button type="button" variant="outline" onClick={() => router.refresh()}>
              <RefreshCw /> Try again
            </Button>
          }
        />
      ) : results.total === 0 ? (
        <EmptyState
          title="No packages match"
          text="Try a different search or widen your price range."
          action={<Button type="button" variant="outline" onClick={clearFilters}>Clear filters</Button>}
        />
      ) : (
        <div
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
          aria-busy={isPending}
        >
          {results.items.map((pkg, index) => (
            <Reveal key={pkg._id} delay={(index % 3) * 0.08}>
              <PublicPackageCard pkg={pkg} categories={categories} />
            </Reveal>
          ))}
        </div>
      )}

      <Pagination
        page={results.page}
        pages={results.totalPages}
        onPage={(page) => updateUrl({ page }, false)}
      />
    </>
  );
}
