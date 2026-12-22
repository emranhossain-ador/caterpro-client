"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Pagination, SearchInput } from "@/components/shared/common";
import { titleCase } from "@/lib/formatters";
import type { Role } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { getManagerProfileByUserId, type ManagerProfile } from "@/lib/api";
import { paginate } from "../tables";
import { AddManagerDialog } from "./add-manager-dialog";
import { ManagersStats } from "./managers-stats";
import { ManagersTable } from "./managers-table";
import {
  DEFAULT_MANAGER_PASSWORD,
  MANAGER_ROLE,
  mapAuthUserToManager,
  type BetterAuthListedUser,
  type ManagerRecord,
} from "./types";

export function ManagersView() {
  const [managers, setManagers] = useState<ManagerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<Record<string, ManagerProfile>>({});

  /** Business info lives in the manager-profiles collection, keyed by the Better Auth user id. */
  const loadProfiles = useCallback(async (list: ManagerRecord[]) => {
    const entries = await Promise.all(
      list.map(async (manager) => {
        try {
          return [manager.id, await getManagerProfileByUserId(manager.id)] as const;
        } catch {
          return null; // no profile created yet (404) or API unreachable
        }
      }),
    );

    const map: Record<string, ManagerProfile> = {};
    for (const entry of entries) {
      if (entry) map[entry[0]] = entry[1];
    }
    setProfiles(map);
  }, []);

  const loadManagers = useCallback(async (silent = false) => {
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
          filterValue: MANAGER_ROLE,
          filterOperator: "eq",
        },
      });

      if (fetchError) {
        setError(fetchError.message || "Could not load catering managers.");
        return;
      }

      const list = (data?.users ?? []).map((u) =>
        mapAuthUserToManager(u as BetterAuthListedUser),
      );
      setManagers(list);
      void loadProfiles(list);
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadProfiles]);

  useEffect(() => {
    void loadManagers(false);
  }, [loadManagers]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return managers;
    return managers.filter((m) =>
      `${m.name} ${m.email} ${m.businessName} ${profiles[m.id]?.businessName ?? ""}`
        .toLowerCase()
        .includes(term),
    );
  }, [managers, profiles, search]);

  const view = paginate(filtered, page);

  async function handleToggleActive(manager: ManagerRecord) {
    setBusyId(manager.id);
    try {
      const result = manager.active
        ? await authClient.admin.banUser({
            userId: manager.id,
            banReason: "Deactivated by administrator",
          })
        : await authClient.admin.unbanUser({
            userId: manager.id,
          });

      if (result.error) {
        toast.error("Update failed", {
          description: result.error.message || "Could not update manager status.",
        });
        return;
      }

      setManagers((prev) =>
        prev.map((item) =>
          item.id === manager.id ? { ...item, active: !manager.active } : item,
        ),
      );
      toast.success(
        manager.active ? `${manager.name} deactivated` : `${manager.name} activated`,
      );
    } catch {
      toast.error("Update failed", {
        description: "Unable to reach the server. Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleChangeRole(manager: ManagerRecord, nextRole: Role) {
    setBusyId(manager.id);
    try {
      const { error: roleError } = await authClient.admin.setRole({
        userId: manager.id,
        role: nextRole,
      });

      if (roleError) {
        toast.error("Role update failed", {
          description: roleError.message || "Could not update manager role.",
        });
        return;
      }

      setManagers((current) => current.filter((item) => item.id !== manager.id));
      toast.success("Role updated", {
        description: `${manager.name} is now ${titleCase(nextRole)}.`,
      });
    } catch {
      toast.error("Role update failed", {
        description: "Unable to reach the server. Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  function handleCreated(manager: ManagerRecord) {
    setManagers((prev) => [manager, ...prev.filter((item) => item.id !== manager.id)]);
    setPage(1);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Catering managers"
        description={`Add and manage Better Auth manager accounts (default password: ${DEFAULT_MANAGER_PASSWORD}).`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => void loadManagers(true)}
              disabled={loading || refreshing}
            >
              <RefreshCw className={refreshing ? "animate-spin" : ""} />
              Refresh
            </Button>
            <AddManagerDialog onCreated={handleCreated} />
          </div>
        }
      />

      <ManagersStats managers={managers} />

      <Card className="min-w-0">
        <SearchInput
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by name, email, or business"
          className="mb-4"
        />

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
            <ManagersTable
              managers={view.rows}
              profiles={profiles}
              busyId={busyId}
              onToggleActive={(m) => void handleToggleActive(m)}
              onChangeRole={handleChangeRole}
            />
            <Pagination page={view.page} pages={view.pages} onPage={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
