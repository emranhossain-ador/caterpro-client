"use client";

import { Avatar, ConfirmDialog, EmptyState, StatusBadge } from "@/components/shared/common";
import { Table } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { day } from "@/lib/formatters";
import type { ManagerProfile } from "@/lib/api";
import type { Role } from "@/types";
import { ManagerDetailsDialog } from "./manager-details-dialog";
import { ManagerRoleSelect } from "./manager-role-select";
import type { ManagerRecord } from "./types";

interface ManagersTableProps {
  managers: ManagerRecord[];
  /** Manager profiles fetched from the API, keyed by user id. */
  profiles: Record<string, ManagerProfile>;
  busyId: string | null;
  onToggleActive: (manager: ManagerRecord) => void;
  onChangeRole: (manager: ManagerRecord, nextRole: Role) => Promise<void>;
}

export function ManagersTable({ managers, profiles, busyId, onToggleActive, onChangeRole }: ManagersTableProps) {
  if (!managers.length) {
    return (
      <EmptyState
        title="No catering managers found"
        text="Add a manager using the button above, or try another search term."
      />
    );
  }

  return (
    <Table>
      <thead>
        <tr>
          <th>Manager</th>
          <th>Business</th>
          <th>Contact</th>
          <th>Joined</th>
          <th>Status</th>
          <th>Active</th>
          <th>Role</th>
          <th>Details</th>
        </tr>
      </thead>
      <tbody>
        {managers.map((manager) => {
          const profile = profiles[manager.id];
          const businessName = profile?.businessName || manager.businessName;
          const businessLine = profile?.businessAddress || profile?.businessDescription;

          return (
            <tr key={manager.id}>
              <td>
                <div className="flex min-w-52 items-center gap-3">
                  <Avatar name={manager.name} src={manager.image || undefined} />
                  <span className="min-w-0 font-medium">
                    {manager.name}
                    <span className="block truncate text-xs font-normal text-muted-foreground">
                      {manager.email}
                    </span>
                  </span>
                </div>
              </td>
              <td className="min-w-40">
                <span className="font-medium">{businessName || "—"}</span>
                {businessLine ? (
                  <span className="block truncate text-xs text-muted-foreground">
                    {businessLine}
                  </span>
                ) : null}
              </td>
              <td className="whitespace-nowrap text-muted-foreground">
                {profile?.businessPhone || manager.phoneNumber || "—"}
              </td>
              <td className="whitespace-nowrap">{day(manager.joined)}</td>
              <td>
                <StatusBadge status={manager.active ? "active" : "inactive"} />
              </td>
              <td>
                <ConfirmDialog
                  title={`${manager.active ? "Deactivate" : "Activate"} ${manager.name}?`}
                  description={
                    manager.active
                      ? "They will be blocked from signing in until reactivated."
                      : "They will be allowed to sign in again."
                  }
                  confirmLabel={manager.active ? "Deactivate" : "Activate"}
                  destructive={manager.active}
                  trigger={
                    <Switch
                      checked={manager.active}
                      disabled={busyId === manager.id}
                      aria-label={`Active: ${manager.name}`}
                    />
                  }
                  onConfirm={() => onToggleActive(manager)}
                />
              </td>
              <td>
                <ManagerRoleSelect
                  manager={manager}
                  disabled={busyId === manager.id}
                  onChangeRole={onChangeRole}
                />
              </td>
              <td>
                <ManagerDetailsDialog manager={manager} profile={profile} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}
