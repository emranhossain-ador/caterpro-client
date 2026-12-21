"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";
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

/** Manager package list: loads the API data and owns every mutation. */
export function PackagesView() {
  const profileState = useManagerProfile();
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

  /** The API stores packages against the manager *profile* id, so filter once it has loaded. */
  const mine = useMemo(
    () => (profileId ? packages.filter((pkg) => pkg.managerId === profileId) : []),
    [packages, profileId],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return mine.filter(
      (pkg) =>
        (!term ||
          `${pkg.name} ${pkg.slug} ${pkg.description ?? ""}`
            .toLowerCase()
            .includes(term)) &&
        (!categoryId || pkg.categoryId === categoryId) &&
        (!status || (pkg.status ?? "DRAFT") === status),
    );
  }, [mine, search, categoryId, status]);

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
      toast.error("Could not update package", { description: message(err) });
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
      toast.success("Package deleted", { description: pkg.name });
    } catch (err) {
      toast.error("Could not delete package", { description: message(err) });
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
    error || (profileState.status === "error" ? profileState.message : "");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Your packages"
        description="Create, update and remove catering packages through the CaterPro API."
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
            {createButton}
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

      {profileState.status === "missing" ? (
        <EmptyState
          title="Business profile required"
          text="Packages are stored against your manager profile. Create the profile first, then packages will work here."
          action={
            <Button asChild>
              <Link href="/dashboard/manager/profile">Set up business profile</Link>
            </Button>
          }
        />
      ) : loading || profileState.status === "loading" ? (
        <Card className="min-w-0 space-y-3" aria-busy="true">
          <Skeleton className="h-10 w-full max-w-md" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </Card>
      ) : !mine.length ? (
        <EmptyState
          title="No packages yet"
          text="Create your first catering package to list menus and take bookings."
          action={createButton}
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
