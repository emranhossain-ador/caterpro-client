import type { Metadata } from "next";
import { MenuItemsView } from "@/components/dashboard/manager/menu-items";

export const metadata: Metadata = {
  title: "Menu Items",
  description: "Create and manage catering menu items for your packages.",
};

export default function Page() {
  return <MenuItemsView />;
}
