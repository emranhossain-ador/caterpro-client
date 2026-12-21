import { PackageDetail } from "@/components/packages/package-detail";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id: slug } = await params;
  return <PackageDetail key={slug} slug={slug} />;
}
