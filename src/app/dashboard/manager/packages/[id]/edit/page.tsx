import { PackageEditor } from "@/components/dashboard/packages";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PackageEditor id={id} role="manager" />;
}
