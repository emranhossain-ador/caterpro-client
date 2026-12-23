"use client";

import { PageHeader } from "@/components/shared/common";
import { useStore } from "@/hooks/use-store";
import { BusinessInfoForm } from "./business-info-form";
import { ChangePasswordForm } from "./change-password-form";
import { ManagerInfoForm } from "./manager-info-form";

export function ManagerProfileView() {
  const { user } = useStore();
  if (!user) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business profile"
        description="Manage your catering business details, personal manager information, and account security."
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-6">
          <BusinessInfoForm user={user} />
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-6">
          <ManagerInfoForm user={user} title="Manager information" />
          <ChangePasswordForm />
        </div>
      </div>
    </div>
  );
}
