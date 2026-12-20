"use client";

import { Calendar, Eye, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Avatar, StatusBadge } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { day, titleCase } from "@/lib/formatters";
import type { CustomerRecord } from "./types";

interface CustomerDetailsDialogProps {
  customer: CustomerRecord;
}

export function CustomerDetailsDialog({ customer }: CustomerDetailsDialogProps) {
  const rows = [
    { icon: Mail, label: "Email", value: customer.email },
    { icon: Phone, label: "Phone", value: customer.phoneNumber || "Not provided" },
    { icon: MapPin, label: "Address", value: customer.address || "Not provided" },
    { icon: ShieldCheck, label: "Role", value: titleCase(customer.role) },
    { icon: Calendar, label: "Joined", value: day(customer.joined) },
  ];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="icon" variant="ghost" aria-label={`View ${customer.name}`}>
          <Eye />
        </Button>
      </DialogTrigger>
      <DialogContent title="Customer details" className="max-w-md">
        <div className="mb-5 flex items-center gap-3.5 rounded-2xl border bg-cream/70 p-3.5 dark:bg-muted/40">
          <Avatar
            name={customer.name}
            src={customer.image || undefined}
            className="size-12 text-sm"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{customer.name}</p>
            <p className="truncate text-xs text-muted-foreground">{customer.email}</p>
          </div>
          <StatusBadge status={customer.active ? "active" : "inactive"} />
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
