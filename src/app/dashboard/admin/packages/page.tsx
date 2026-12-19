import { PackageAdmin, PackageEditor } from "@/components/dashboard/packages";

export default async function Page({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  return edit ? <PackageEditor id={edit} role="admin" /> : <PackageAdmin role="admin" />;
}
