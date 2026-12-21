"use client";

import { PageHeader } from "@/components/shared/common";
import { useStore } from "@/hooks/use-store";
import type { Business } from "@/types";
import { BusinessInfoForm } from "./business-info-form";
import { ChangePasswordForm } from "./change-password-form";
import { ManagerInfoForm } from "./manager-info-form";

export function ManagerProfileView() {
  const { user, businesses } = useStore();
  if (!user) return null;

  const business: Business = businesses.find((b) => b.managerId === user.id) ?? {
    managerId: user.id,
    name: "",
    description: "",
    phone: user.phone ?? "",
    address: user.address ?? "",
    image: "",
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business profile"
        description="Manage your catering business details, personal manager information, and account security."
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-6">
          <BusinessInfoForm business={business} />
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-6">
          <ManagerInfoForm user={user} />
          <ChangePasswordForm />
        </div>
      </div>
    </div>
  );
}
