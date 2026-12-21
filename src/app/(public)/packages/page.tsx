import type { Metadata } from "next";
import { PackageExplorer } from "@/components/packages/explorer";
import { loadPublishedPackageListing } from "@/lib/package-listing";

export const metadata: Metadata = { title: "Catering Packages" };

type SearchParams = Record<string, string | string[] | undefined>;

export default async function PackagesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const listing = await loadPublishedPackageListing(await searchParams);

  return (
    <div className="container-page py-12">
      <p className="eyebrow">Discover</p>
      <h1 className="heading mt-2 text-4xl sm:text-5xl">Catering packages</h1>
      <p className="mt-3 mb-8 max-w-xl text-muted-foreground">
        Browse published menus from catering managers. Compare pricing, guest capacity, and what’s included.
      </p>
      <PackageExplorer {...listing} />
    </div>
  );
}
