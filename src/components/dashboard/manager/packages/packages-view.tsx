"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { toast } from "react-toastify";
import { EmptyState, PageHeader, Pagination } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { useManagerProfile } from "@/hooks/use-manager-profile";
import {
  ApiRequestError,
  deleteCateringPackage,
  getCateringPackages,
  getCategories,
  updateCateringPackage,
  type CateringPackage,
  type Category,
  type PackageStatus,
  type UpdateCateringPackageInput,
} from "@/lib/api";
import { titleCase } from "@/lib/formatters";
import { paginate } from "../../tables";
import { PackageFilters } from "./package-filters";
import { PackagesTable } from "./packages-table";

function message(err: unknown) {
  return err instanceof ApiRequestError
    ? err.message
    : "Unable to reach the API. Please try again.";
}

type PackagesViewMode = "manager" | "admin";

/** Shared package list used by managers (own packages) and admins (all packages). */
export function PackagesView({ mode = "manager" }: { mode?: PackagesViewMode }) {
  const isAdmin = mode === "admin";
  const profileState = useManagerProfile();
  const managerProfileReady = profileState.status === "ready";
  const canLoadPackages = isAdmin || managerProfileReady;
  const [packages, setPackages] = useState<CateringPackage[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const profileId = profileState.status === "ready" ? profileState.profile._id : null;

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const [list, categoryList] = await Promise.all([
        getCateringPackages(),
        getCategories(),
      ]);
      setPackages(list);
      setCategories(categoryList);
    } catch (err) {
      setError(message(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  /** Managers only see their own packages; admins receive every package from the same API. */
  const visiblePackages = useMemo(
    () => (isAdmin ? packages : profileId ? packages.filter((pkg) => pkg.managerId === profileId) : []),
    [isAdmin, packages, profileId],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return visiblePackages.filter(
      (pkg) =>
        (!term ||
          `${pkg.name} ${pkg.slug} ${pkg.description ?? ""}`
            .toLowerCase()
            .includes(term)) &&
        (!categoryId || pkg.categoryId === categoryId) &&
        (!status || (pkg.status ?? "DRAFT") === status),
    );
  }, [visiblePackages, search, categoryId, status]);

  const view = paginate(filtered, page);

  async function patch(
    pkg: CateringPackage,
    input: UpdateCateringPackageInput,
    success: string,
  ) {
    setBusyId(pkg._id);
    try {
      const updated = await updateCateringPackage(pkg._id, input);
      setPackages((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
      toast.success(success);
    } catch (err) {
      toast.error("Could not update package");
    } finally {
      setBusyId(null);
    }
  }

  function handleStatusChange(pkg: CateringPackage, next: PackageStatus) {
    void patch(pkg, { status: next }, `${pkg.name} is now ${titleCase(next.toLowerCase())}`);
  }

  function handleToggleAvailability(pkg: CateringPackage) {
    const next = pkg.availabilityStatus === "AVAILABLE" ? "UNAVAILABLE" : "AVAILABLE";
    void patch(
      pkg,
      { availabilityStatus: next },
      `${pkg.name} is now ${next === "AVAILABLE" ? "available" : "unavailable"}`,
    );
  }

  async function handleDelete(pkg: CateringPackage) {
    try {
      await deleteCateringPackage(pkg._id);
      setPackages((prev) => prev.filter((item) => item._id !== pkg._id));
      toast.success("Package deleted");
    } catch (err) {
      toast.error("Could not delete package");
    }
  }

  const createButton = (
    <Button asChild>
      <Link href="/dashboard/manager/packages/create">
        <Plus />
        Create package
      </Link>
    </Button>
  );

  const combinedError =
    error || (!isAdmin && profileState.status === "error" ? profileState.message : "");

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAdmin ? "All packages" : "Your packages"}
        description={isAdmin
          ? "View, update, change status and remove catering packages through the CaterPro API. Admins cannot create packages."
          : "Create, update and remove catering packages through the CaterPro API."}
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => void load(true)}
              disabled={loading || refreshing}
            >
              <RefreshCw className={refreshing ? "animate-spin" : ""} />
              Refresh
            </Button>
            {!isAdmin && createButton}
          </div>
        }
      />

      {combinedError && (
        <p
          role="alert"
          className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
        >
          {combinedError}
        </p>
      )}

      {!isAdmin && profileState.status === "missing" ? (
        <EmptyState
          title="Business profile required"
          text="Packages are stored against your manager profile. Create the profile first, then packages will work here."
          action={
            <Button asChild>
              <Link href="/dashboard/manager/profile">Set up business profile</Link>
            </Button>
          }
        />
      ) : loading || (!isAdmin && profileState.status === "loading") ? (
        <Card className="min-w-0 space-y-3" aria-busy="true">
          <Skeleton className="h-10 w-full max-w-md" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </Card>
      ) : !visiblePackages.length ? (
        <EmptyState
          title={isAdmin ? "No packages yet" : "No packages yet"}
          text={isAdmin
            ? "Catering packages created by managers will appear here."
            : "Create your first catering package to list menus and take bookings."}
          action={isAdmin ? undefined : createButton}
        />
      ) : (
        <Card className="min-w-0">
          <div className="mb-4">
            <PackageFilters
              search={search}
              onSearch={(value) => {
                setSearch(value);
                setPage(1);
              }}
              categoryId={categoryId}
              onCategoryId={(value) => {
                setCategoryId(value);
                setPage(1);
              }}
              status={status}
              onStatus={(value) => {
                setStatus(value);
                setPage(1);
              }}
              categories={categories}
            />
          </div>

          {!filtered.length ? (
            <EmptyState
              title="No packages match"
              text="Adjust the search or filters to see more packages."
            />
          ) : (
            <PackagesTable
              mode={mode}
              packages={view.rows}
              categories={categories}
              busyId={busyId}
              onStatusChange={handleStatusChange}
              onToggleAvailability={handleToggleAvailability}
              onDelete={(pkg) => void handleDelete(pkg)}
            />
          )}

          <Pagination page={view.page} pages={view.pages} onPage={setPage} />
        </Card>
      )}
    </div>
  );
}
