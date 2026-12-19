import { PackageDetail } from "@/components/packages/package-detail";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PackageDetail key={id} id={id} />;
}
