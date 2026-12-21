import { PackageExplorer } from "@/components/packages/explorer";
import { PageHeader } from "@/components/shared/common";
import { loadPublishedPackageListing } from "@/lib/package-listing";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const listing = await loadPublishedPackageListing(await searchParams);

  return (
    <>
      <PageHeader title="Explore packages" description="Find a menu for your next event." />
      <PackageExplorer {...listing} />
    </>
  );
}
