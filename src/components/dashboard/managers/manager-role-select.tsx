"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/input";
import { titleCase } from "@/lib/formatters";
import type { Role } from "@/types";
import type { ManagerRecord } from "./types";

interface ManagerRoleSelectProps {
  manager: ManagerRecord;
  disabled?: boolean;
  onChangeRole: (manager: ManagerRecord, nextRole: Role) => Promise<void>;
}

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: "customer", label: "Customer" },
  { value: "manager", label: "Catering Manager" },
  { value: "admin", label: "Admin" },
];

export function ManagerRoleSelect({
  manager,
  disabled = false,
  onChangeRole,
}: ManagerRoleSelectProps) {
  const [pendingRole, setPendingRole] = useState<Role | null>(null);
  const [updating, setUpdating] = useState(false);

  async function confirmChange() {
    if (!pendingRole) return;
    setUpdating(true);
    try {
      await onChangeRole(manager, pendingRole);
      setPendingRole(null);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <>
      <NativeSelect
        aria-label={`Role of ${manager.name}`}
        className="w-40"
        value={manager.role}
        disabled={disabled || updating}
        onChange={(event) => {
          const nextRole = event.target.value as Role;
          if (nextRole !== manager.role) setPendingRole(nextRole);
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
            title="Change manager role?"
            description={`${manager.name} (${manager.email}) will be changed from ${titleCase(manager.role)} to ${titleCase(pendingRole)} and removed from the Managers list.`}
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
                    <Loader2 className="animate-spin" /> Updating…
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
