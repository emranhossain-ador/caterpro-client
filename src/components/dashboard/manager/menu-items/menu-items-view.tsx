"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, PageHeader, Pagination, SearchInput } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, Skeleton } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/input";
import { useManagerProfile } from "@/hooks/use-manager-profile";
import {
  ApiRequestError,
  MENU_CATEGORY_OPTIONS,
  deleteMenuItem,
  getMenuItems,
  updateMenuItem,
  type MenuItemRecord,
} from "@/lib/api";
import { paginate } from "../../tables";
import { MenuItemDialog } from "./menu-item-dialog";
import { MenuItemsTable } from "./menu-items-table";

export function MenuItemsView() {
  const profileState = useManagerProfile();
  const managerId = profileState.status === "ready" ? profileState.profile._id : null;

  const [items, setItems] = useState<MenuItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItemRecord | null>(null);

  const loadItems = useCallback(
    async (silent = false) => {
      if (!managerId) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const list = await getMenuItems(managerId);
        setItems(list);
      } catch (err) {
        setError(
          err instanceof ApiRequestError
            ? err.message
            : "Unable to reach the API. Please try again.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [managerId],
  );

  useEffect(() => {
    if (managerId) {
      void loadItems(false);
    } else if (profileState.status !== "loading") {
      setLoading(false);
    }
  }, [loadItems, managerId, profileState.status]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCategory = !categoryFilter || item.category === categoryFilter;
      const matchesSearch =
        !term ||
        `${item.name} ${item.description ?? ""}`.toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [items, search, categoryFilter]);

  const view = paginate(filtered, page);

  function openCreateModal() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEditModal(item: MenuItemRecord) {
    setEditing(item);
    setDialogOpen(true);
  }

  function handleSaved(saved: MenuItemRecord) {
    setItems((prev) => {
      const exists = prev.some((item) => item._id === saved._id);
      return exists
        ? prev.map((item) => (item._id === saved._id ? saved : item))
        : [saved, ...prev];
    });
    setPage(1);
  }

  async function handleToggleAvailable(item: MenuItemRecord) {
    setBusyId(item._id);
    const nextAvailable = !(item.isAvailable ?? true);

    try {
      const updated = await updateMenuItem(item._id, { isAvailable: nextAvailable });
      setItems((prev) =>
        prev.map((row) => (row._id === updated._id ? updated : row)),
      );
      toast.success(
        `${updated.name} is now ${nextAvailable ? "available" : "unavailable"}`,
      );
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : "Unable to reach the API. Please try again.";
      toast.error("Could not update availability", { description: message });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: MenuItemRecord) {
    setBusyId(item._id);
    try {
      await deleteMenuItem(item._id);
      setItems((prev) => prev.filter((row) => row._id !== item._id));
      toast.success("Menu item deleted", { description: item.name });
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : "Unable to reach the API. Please try again.";
      toast.error("Could not delete menu item", { description: message });
    } finally {
      setBusyId(null);
    }
  }

  if (profileState.status === "loading") {
    return (
      <div className="space-y-5" aria-busy="true">
        <PageHeader title="Menu items" />
        <Card className="space-y-3">
          <Skeleton className="h-10" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </Card>
      </div>
    );
  }

  if (profileState.status === "error") {
    return (
      <div className="space-y-5">
        <PageHeader title="Menu items" />
        <p
          role="alert"
          className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
        >
          {profileState.message}
        </p>
      </div>
    );
  }

  if (profileState.status === "missing") {
    return (
      <div className="space-y-5">
        <PageHeader title="Menu items" />
        <EmptyState
          title="Business profile required"
          text="Create your catering business profile first before adding menu items."
          action={
            <Button asChild>
              <Link href="/dashboard/manager/profile">Set up business profile</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Menu items"
        description="Manage dishes and drinks saved in your catering menu library."
      />

      <Card className="min-w-0">
        {/* Card header with title + Create new modal trigger */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
          <div>
            <CardTitle className="mb-0">Your menu items ({items.length})</CardTitle>
            <p className="text-xs text-muted-foreground">
              Add appetizers, main courses, desserts, and beverages.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadItems(true)}
              disabled={loading || refreshing}
            >
              <RefreshCw className={refreshing ? "animate-spin" : ""} />
              Refresh
            </Button>
            <Button type="button" size="sm" onClick={openCreateModal}>
              <Plus />
              Create new
            </Button>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-3">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search menu items"
            className="basis-60"
          />
          <NativeSelect
            aria-label="Filter by category"
            className="w-auto"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {MENU_CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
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
            <MenuItemsTable
              items={view.rows}
              busyId={busyId}
              onEdit={openEditModal}
              onToggleAvailable={(item) => void handleToggleAvailable(item)}
              onDelete={(item) => void handleDelete(item)}
            />
            <Pagination page={view.page} pages={view.pages} onPage={setPage} />
          </>
        )}
      </Card>

      {managerId && (
        <MenuItemDialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) setEditing(null);
          }}
          managerId={managerId}
          editing={editing}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
