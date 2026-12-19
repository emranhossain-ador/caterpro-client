"use client";

import { useState } from "react";
import { EmptyState, Pagination, SearchInput } from "@/components/shared/common";
import { Reveal } from "@/components/shared/motion";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { isPublic, queryPackages, type PackageQuery } from "@/services/package.service";
import { PackageCard } from "./package-card";

export function PackageExplorer({ initialCategory = "" }: { initialCategory?: string }) {
  const { packages, categories } = useStore();
  const empty: PackageQuery = { search: "", category: "", maxPrice: 0, sort: "", page: 1 };
  const [q, setQ] = useState<PackageQuery>({ ...empty, category: initialCategory });
  const set = (patch: PackageQuery) => setQ((prev) => ({ ...prev, page: 1, ...patch }));
  const result = queryPackages(packages.filter(isPublic), q);
  const clear = <Button variant="outline" onClick={() => setQ(empty)}>Clear filters</Button>;

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <SearchInput value={q.search ?? ""} onChange={(search) => set({ search })} placeholder="Search packages" />
        <NativeSelect aria-label="Category" value={q.category} onChange={(e) => set({ category: e.target.value })}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Price range" value={q.maxPrice} onChange={(e) => set({ maxPrice: Number(e.target.value) })}>
          <option value={0}>Any price</option>
          {[500, 750, 1000, 1500].map((n) => <option key={n} value={n}>Up to ৳{n} / person</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Sort" value={q.sort} onChange={(e) => set({ sort: e.target.value as PackageQuery["sort"] })}>
          <option value="">Recommended</option>
          <option value="asc">Price: Low to High</option>
          <option value="desc">Price: High to Low</option>
        </NativeSelect>
        {clear}
      </div>
      <p className="my-5 text-sm text-muted-foreground" aria-live="polite">{result.total} {result.total === 1 ? "package" : "packages"} found</p>
      {result.total === 0 ? (
        <EmptyState title="No packages match" text="Try a different search or widen the price range." action={clear} />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {result.items.map((p, i) => <Reveal key={p.id} delay={(i % 3) * 0.08}><PackageCard pkg={p} /></Reveal>)}
        </div>
      )}
      <Pagination page={result.page} pages={result.pages} onPage={(page) => setQ((prev) => ({ ...prev, page }))} />
    </>
  );
}
