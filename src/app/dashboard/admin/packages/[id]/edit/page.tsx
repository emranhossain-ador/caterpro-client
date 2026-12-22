import { PackageEditor } from "@/components/dashboard/manager/packages";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PackageEditor mode="admin" packageId={id} />;
}
