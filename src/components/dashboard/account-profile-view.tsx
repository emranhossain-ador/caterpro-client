"use client";

import { PageHeader } from "@/components/shared/common";
import { AccountProfileForm } from "@/components/forms/account-profile-form";
import { ChangePasswordForm } from "@/components/forms/change-password-form";
import type { User } from "@/types";

export function AccountProfileView({ user, title, description }: {
  user: User;
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <AccountProfileForm user={user} />
        <ChangePasswordForm />
      </div>
    </div>
  );
}
