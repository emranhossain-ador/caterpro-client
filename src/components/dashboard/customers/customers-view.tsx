"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Pagination, SearchInput } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { Tabs } from "@/components/ui/controls";
import { authClient } from "@/lib/auth-client";
import { titleCase } from "@/lib/formatters";
import type { Role } from "@/types";
import { paginate } from "../tables";
import { CustomersStats } from "./customers-stats";
import { CustomersTable } from "./customers-table";
import {
  CUSTOMER_ROLE,
  mapAuthUserToCustomer,
  type BetterAuthListedCustomer,
  type CustomerRecord,
} from "./types";

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

export function CustomersView() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadCustomers = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await authClient.admin.listUsers({
        query: {
          limit: 100,
          sortBy: "createdAt",
          sortDirection: "desc",
          filterField: "role",
          filterValue: CUSTOMER_ROLE,
          filterOperator: "eq",
        },
      });

      if (fetchError) {
        setError(fetchError.message || "Could not load customers.");
        return;
      }

      const list = (data?.users ?? []).map((u) =>
        mapAuthUserToCustomer(u as BetterAuthListedCustomer),
      );
      setCustomers(list);
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadCustomers(false);
  }, [loadCustomers]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return customers.filter((customer) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && customer.active) ||
        (statusFilter === "inactive" && !customer.active);
      const matchesSearch =
        !term ||
        `${customer.name} ${customer.email} ${customer.phoneNumber}`
          .toLowerCase()
          .includes(term);
      return matchesStatus && matchesSearch;
    });
  }, [customers, search, statusFilter]);

  const view = paginate(filtered, page);

  async function handleToggleStatus(customer: CustomerRecord) {
    setBusyId(customer.id);
    try {
      const result = customer.active
        ? await authClient.admin.banUser({
            userId: customer.id,
            banReason: "Deactivated by administrator",
          })
        : await authClient.admin.unbanUser({
            userId: customer.id,
          });

      if (result.error) {
        toast.error("Status update failed", {
          description: result.error.message || "Could not update customer status.",
        });
        return;
      }

      setCustomers((prev) =>
        prev.map((item) =>
          item.id === customer.id ? { ...item, active: !customer.active } : item,
        ),
      );
      toast.success(
        customer.active
          ? `${customer.name} deactivated`
          : `${customer.name} activated`,
      );
    } catch {
      toast.error("Status update failed", {
        description: "Unable to reach the server. Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleChangeRole(customer: CustomerRecord, nextRole: Role) {
    setBusyId(customer.id);
    try {
      const { error: roleError } = await authClient.admin.setRole({
        userId: customer.id,
        role: nextRole,
      });

      if (roleError) {
        toast.error("Role update failed", {
          description: roleError.message || "Could not update customer role.",
        });
        return;
      }

      // Remove from the customer list when promoted to manager or admin.
      setCustomers((prev) => prev.filter((item) => item.id !== customer.id));
      toast.success("Role updated!", {
        description: `${customer.name} is now ${titleCase(nextRole)}.`,
      });
    } catch {
      toast.error("Role update failed", {
        description: "Unable to reach the server. Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customers"
        description="View registered customer accounts, update roles, and control account status."
        action={
          <Button
            variant="outline"
            onClick={() => void loadCustomers(true)}
            disabled={loading || refreshing}
          >
            <RefreshCw className={refreshing ? "animate-spin" : ""} />
            Refresh
          </Button>
        }
      />

      <CustomersStats customers={customers} />

      <Card className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search by name, email, or phone"
            className="basis-60"
          />
          <Tabs
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value);
              setPage(1);
            }}
            tabs={STATUS_TABS}
          />
        </div>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
          >
            {error}
          </p>
        )}

        {loading ? (
          <div className="space-y-3 py-2" aria-busy="true">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : (
          <>
            <CustomersTable
              customers={view.rows}
              busyId={busyId}
              onToggleStatus={(c) => void handleToggleStatus(c)}
              onChangeRole={handleChangeRole}
            />
            <Pagination page={view.page} pages={view.pages} onPage={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
