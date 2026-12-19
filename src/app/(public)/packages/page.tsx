import type { Metadata } from "next";
import { PackageExplorer } from "@/components/packages/explorer";

export const metadata: Metadata = { title: "Catering Packages" };

export default async function PackagesPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  return (
    <div className="container-page py-12">
      <p className="eyebrow">Discover</p>
      <h1 className="heading mt-2 text-4xl sm:text-5xl">Catering packages</h1>
      <p className="mt-3 mb-8 max-w-xl text-muted-foreground">Every package shows its full menu, minimum guests and fixed price per person.</p>
      <PackageExplorer key={category} initialCategory={category} />
    </div>
  );
}
