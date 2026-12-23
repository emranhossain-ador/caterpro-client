"use client";

import { useStore } from "@/hooks/use-store";
import { AccountProfileView } from "./account-profile-view";

export function AdminProfileView() {
  const { user } = useStore();
  if (!user || user.role !== "admin") return null;

  return (
    <AccountProfileView
      user={user}
      title="Administrator profile"
      description="Update your administrator account information and password."
    />
  );
}
