"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { EmptyState, PageHeader } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { useManagerProfile } from "@/hooks/use-manager-profile";
import {
  ApiRequestError,
  getCateringPackageById,
  getCategories,
  getMenuItems,
  type CateringPackage,
  type Category,
  type MenuItemRecord,
} from "@/lib/api";
import { PackageForm } from "./package-form";

type PackageEditorMode = "manager" | "admin";

/** Shared create/edit shell. Managers create; admins can only edit an existing package. */
export function PackageEditor({ packageId, mode = "manager" }: { packageId?: string; mode?: PackageEditorMode }) {
  const isAdmin = mode === "admin";
  const BACK = isAdmin ? "/dashboard/admin/packages" : "/dashboard/manager/packages";
  const router = useRouter();
  const profileState = useManagerProfile();
  const managerProfileId = profileState.status === "ready" ? profileState.profile._id : undefined;
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemRecord[]>([]);
  const [initial, setInitial] = useState<CateringPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);

    try {
      const [categoryList, pkg] = await Promise.all([
        getCategories(),
        packageId ? getCateringPackageById(packageId) : Promise.resolve(null),
      ]);
      const managerForMenuItems = isAdmin ? pkg?.managerId : managerProfileId;
      const items = managerForMenuItems ? await getMenuItems(managerForMenuItems) : [];

      const activeCategory = categoryList.filter((category) => category.isActive);

      setCategories(activeCategory);
      setInitial(pkg);
      setMenuItems(items);
    } catch (err) {
      if (packageId && err instanceof ApiRequestError && (err.status === 404 || err.status === 400)) {
        setNotFound(true);
      } else {
        setError(
          err instanceof ApiRequestError
            ? err.message
            : "Unable to reach the API. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin, managerProfileId, packageId]);

  useEffect(() => {
    void load();
  }, [load]);

  const profileError = !isAdmin && profileState.status === "error" ? profileState.message : "";

  if (loading || (!isAdmin && profileState.status === "loading")) {
    return (
      <div className="space-y-5" aria-busy="true">
        <PageHeader title={packageId ? "Edit package" : "Create package"} />
        <Card className="max-w-3xl min-w-0 space-y-4">
          <Skeleton className="h-10" />
          <Skeleton className="h-24" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </Card>
      </div>
    );
  }

  if (error || profileError) {
    return (
      <div className="space-y-5">
        <PageHeader title={packageId ? "Edit package" : "Create package"} />
        <p
          role="alert"
          className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
        >
          {error || profileError}
        </p>
        <Button asChild variant="outline">
          <Link href={BACK}>Back to packages</Link>
        </Button>
      </div>
    );
  }

  if (!isAdmin && profileState.status === "missing") {
    return (
      <div className="space-y-5">
        <PageHeader title="Create package" />
        <EmptyState
          title="Business profile required"
          text="Packages are stored against your manager profile. Create the profile first, then come back here."
          action={
            <Button asChild>
              <Link href="/dashboard/manager/profile">Set up business profile</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (notFound || (packageId && !initial)) {
    return (
      <div className="space-y-5">
        <PageHeader title="Package not found" />
        <EmptyState
          title="Package not found"
          text="It may have been deleted, or the link is no longer valid."
          action={
            <Button asChild>
              <Link href={BACK}>Back to packages</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (isAdmin && !packageId) {
    return (
      <div className="space-y-5">
        <PageHeader title="Create package" />
        <EmptyState
          title="Admins cannot create packages"
          text="Only catering managers can create new packages. Admins can view, update, change status, and delete existing packages."
          action={
            <Button asChild variant="outline">
              <Link href={BACK}>Back to packages</Link>
            </Button>
          }
        />
      </div>
    );
  }

  // Managers need a ready profile past this point; admins use the package's manager.
  if (!isAdmin && profileState.status !== "ready") return null;
  if (isAdmin && !initial) return null;

  const managerId = isAdmin
    ? initial?.managerId ?? ""
    : profileState.status === "ready"
      ? profileState.profile._id
      : "";

  return (
    <div className="space-y-5">
      <PageHeader
        title={initial ? `Edit ${initial.name}` : "Create package"}
        description="Package details are saved through the CaterPro API."
        action={
          <Button asChild variant="outline">
            <Link href={BACK}>Back to packages</Link>
          </Button>
        }
      />

      <Card className="max-w-3xl min-w-0">
        <PackageForm
          key={packageId ?? "new"}
          categories={categories}
          menuItems={menuItems}
          managerId={managerId}
          initial={initial ?? undefined}
          onSuccess={() => router.replace(BACK)}
          onCancel={() => router.push(BACK)}
        />
      </Card>
    </div>
  );
}
