import { PackageExplorer } from "@/components/packages/explorer";
import { PageHeader } from "@/components/shared/common";

export default function Page() {
  return <><PageHeader title="Explore packages" description="Find a menu for your next event." /><PackageExplorer /></>;
}
