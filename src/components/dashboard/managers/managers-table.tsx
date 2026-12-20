"use client";

import { Avatar, ConfirmDialog, EmptyState, StatusBadge } from "@/components/shared/common";
import { Table } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { day } from "@/lib/formatters";
import { ManagerDetailsDialog } from "./manager-details-dialog";
import type { ManagerRecord } from "./types";

interface ManagersTableProps {
  managers: ManagerRecord[];
  busyId: string | null;
  onToggleActive: (manager: ManagerRecord) => void;
}

export function ManagersTable({ managers, busyId, onToggleActive }: ManagersTableProps) {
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
          <th>Details</th>
        </tr>
      </thead>
      <tbody>
        {managers.map((manager) => (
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
            <td className="min-w-36">{manager.businessName || "—"}</td>
            <td className="whitespace-nowrap text-muted-foreground">
              {manager.phoneNumber || "—"}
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
                    aria-label={`Account active: ${manager.name}`}
                  />
                }
                onConfirm={() => onToggleActive(manager)}
              />
            </td>
            <td>
              <ManagerDetailsDialog manager={manager} />
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
