"use client";

import {
  Building2,
  Calendar,
  Eye,
  FileText,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { Avatar, StatusBadge } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { day, titleCase } from "@/lib/formatters";
import type { ManagerProfile } from "@/lib/api";
import type { ManagerRecord } from "./types";

interface ManagerDetailsDialogProps {
  manager: ManagerRecord;
  /** Manager profile loaded from GET /manager-profiles/user/:userId. */
  profile?: ManagerProfile;
}

type DetailRow = { icon: LucideIcon; label: string; value: string };

export function ManagerDetailsDialog({ manager, profile }: ManagerDetailsDialogProps) {
  const businessName = profile?.businessName || manager.businessName;

  const rows: DetailRow[] = [
    { icon: Mail, label: "Email", value: manager.email },
    {
      icon: Phone,
      label: "Phone",
      value: profile?.businessPhone || manager.phoneNumber || "Not provided",
    },
    { icon: Building2, label: "Business", value: businessName || "Not provided" },
    ...(profile?.businessDescription
      ? [{ icon: FileText, label: "About", value: profile.businessDescription }]
      : []),
    ...(profile?.businessEmail && profile.businessEmail !== manager.email
      ? [{ icon: Mail, label: "Business email", value: profile.businessEmail }]
      : []),
    {
      icon: MapPin,
      label: "Address",
      value: profile?.businessAddress || manager.address || "Not provided",
    },
    { icon: ShieldCheck, label: "Role", value: titleCase(manager.role) },
    { icon: Calendar, label: "Joined", value: day(manager.joined) },
  ];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="icon" variant="ghost" aria-label={`View ${manager.name}`}>
          <Eye />
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Manager details"
        description={businessName || undefined}
        className="max-w-md"
      >
        <div className="mb-5 flex items-center gap-3.5 rounded-2xl border bg-cream/70 p-3.5 dark:bg-muted/40">
          <Avatar name={manager.name} src={manager.image || undefined} className="size-12 text-sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{manager.name}</p>
            <p className="truncate text-xs text-muted-foreground">{manager.email}</p>
          </div>
          {profile?.businessLogo ? (
            <div className="relative size-11 shrink-0 overflow-hidden rounded-lg border bg-card">
              <SafeImage
                src={profile.businessLogo}
                alt={`${businessName || "Business"} logo`}
                sizes="44px"
              />
            </div>
          ) : null}
          <StatusBadge status={manager.active ? "active" : "inactive"} />
        </div>

        <dl className="divide-y text-sm">
          {rows.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center justify-between gap-3 py-2.5">
              <dt className="flex items-center gap-2 text-muted-foreground">
                <Icon className="size-4 text-gold-ink" />
                {label}
              </dt>
              <dd className="text-right font-medium break-all">{value}</dd>
            </div>
          ))}
        </dl>

        {!profile ? (
          <p className="mt-4 rounded-xl border border-dashed px-3.5 py-2.5 text-xs text-muted-foreground">
            No business profile has been created for this manager yet — the values above
            come from their account.
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
