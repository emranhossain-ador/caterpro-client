import { PackageEditor, PackagesView } from "@/components/dashboard/manager/packages";

export default async function Page({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  return edit
    ? <PackageEditor mode="admin" packageId={edit} />
    : <PackagesView mode="admin" />;
}
