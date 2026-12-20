"use client";

import { Avatar, ConfirmDialog, EmptyState, StatusBadge } from "@/components/shared/common";
import { Table } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { day } from "@/lib/formatters";
import type { Role } from "@/types";
import { CustomerDetailsDialog } from "./customer-details-dialog";
import { CustomerRoleSelect } from "./customer-role-select";
import type { CustomerRecord } from "./types";

interface CustomersTableProps {
  customers: CustomerRecord[];
  busyId: string | null;
  onToggleStatus: (customer: CustomerRecord) => void;
  onChangeRole: (customer: CustomerRecord, nextRole: Role) => Promise<void>;
}

export function CustomersTable({
  customers,
  busyId,
  onToggleStatus,
  onChangeRole,
}: CustomersTableProps) {
  if (!customers.length) {
    return (
      <EmptyState
        title="No customers found"
        text="Registered customer accounts will appear here. Try another search or status filter."
      />
    );
  }

  return (
    <Table>
      <thead>
        <tr>
          <th>Customer</th>
          <th>Phone</th>
          <th>Joined</th>
          <th>Status</th>
          <th>Active</th>
          <th>Role</th>
          <th>Details</th>
        </tr>
      </thead>
      <tbody>
        {customers.map((customer) => {
          const isBusy = busyId === customer.id;
          return (
            <tr key={customer.id}>
              <td>
                <div className="flex min-w-52 items-center gap-3">
                  <Avatar name={customer.name} src={customer.image || undefined} />
                  <span className="min-w-0 font-medium">
                    {customer.name}
                    <span className="block truncate text-xs font-normal text-muted-foreground">
                      {customer.email}
                    </span>
                  </span>
                </div>
              </td>
              <td className="whitespace-nowrap text-muted-foreground">
                {customer.phoneNumber || "—"}
              </td>
              <td className="whitespace-nowrap">{day(customer.joined)}</td>
              <td>
                <StatusBadge status={customer.active ? "active" : "inactive"} />
              </td>
              <td>
                <ConfirmDialog
                  title={`${customer.active ? "Deactivate" : "Activate"} ${customer.name}?`}
                  description={
                    customer.active
                      ? "They will be blocked from signing in until reactivated."
                      : "They will be allowed to sign in again."
                  }
                  confirmLabel={customer.active ? "Deactivate" : "Activate"}
                  destructive={customer.active}
                  trigger={
                    <Switch
                      checked={customer.active}
                      disabled={isBusy}
                      aria-label={`Account active: ${customer.name}`}
                    />
                  }
                  onConfirm={() => onToggleStatus(customer)}
                />
              </td>
              <td>
                <CustomerRoleSelect
                  customer={customer}
                  disabled={isBusy}
                  onChangeRole={onChangeRole}
                />
              </td>
              <td>
                <CustomerDetailsDialog customer={customer} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}
