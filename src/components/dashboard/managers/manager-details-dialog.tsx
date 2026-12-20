"use client";

import { Building2, Calendar, Eye, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Avatar, StatusBadge } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { day, titleCase } from "@/lib/formatters";
import type { ManagerRecord } from "./types";

interface ManagerDetailsDialogProps {
  manager: ManagerRecord;
}

export function ManagerDetailsDialog({ manager }: ManagerDetailsDialogProps) {
  const rows = [
    { icon: Mail, label: "Email", value: manager.email },
    { icon: Phone, label: "Phone", value: manager.phoneNumber || "Not provided" },
    { icon: Building2, label: "Business", value: manager.businessName || "Not provided" },
    { icon: MapPin, label: "Address", value: manager.address || "Not provided" },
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
      <DialogContent title="Manager details" className="max-w-md">
        <div className="mb-5 flex items-center gap-3.5 rounded-2xl border bg-cream/70 p-3.5 dark:bg-muted/40">
          <Avatar name={manager.name} src={manager.image || undefined} className="size-12 text-sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{manager.name}</p>
            <p className="truncate text-xs text-muted-foreground">{manager.email}</p>
          </div>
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
      </DialogContent>
    </Dialog>
  );
}
