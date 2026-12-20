"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/input";
import { titleCase } from "@/lib/formatters";
import type { Role } from "@/types";
import type { CustomerRecord } from "./types";

interface CustomerRoleSelectProps {
  customer: CustomerRecord;
  disabled?: boolean;
  onChangeRole: (customer: CustomerRecord, nextRole: Role) => Promise<void>;
}

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: "customer", label: "Customer" },
  { value: "manager", label: "Catering Manager" },
  { value: "admin", label: "Admin" },
];

export function CustomerRoleSelect({
  customer,
  disabled = false,
  onChangeRole,
}: CustomerRoleSelectProps) {
  const [pendingRole, setPendingRole] = useState<Role | null>(null);
  const [updating, setUpdating] = useState(false);

  async function confirmChange() {
    if (!pendingRole) return;
    setUpdating(true);
    try {
      await onChangeRole(customer, pendingRole);
      setPendingRole(null);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <>
      <NativeSelect
        aria-label={`Role of ${customer.name}`}
        className="w-40"
        value={customer.role}
        disabled={disabled || updating}
        onChange={(e) => {
          const next = e.target.value as Role;
          if (next !== customer.role) {
            setPendingRole(next);
          }
        }}
      >
        {ROLE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelect>

      <Dialog
        open={!!pendingRole}
        onOpenChange={(open: boolean) => {
          if (!open && !updating) setPendingRole(null);
        }}
      >
        {pendingRole && (
          <DialogContent
            title="Change customer role?"
            description={`${customer.name} (${customer.email}) will be changed from ${titleCase(customer.role)} to ${titleCase(pendingRole)}.`}
            className="max-w-md"
          >
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={updating}
                onClick={() => setPendingRole(null)}
              >
                Go back
              </Button>
              <Button type="button" disabled={updating} onClick={() => void confirmChange()}>
                {updating ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Updating…
                  </>
                ) : (
                  "Change role"
                )}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
