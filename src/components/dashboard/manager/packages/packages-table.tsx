"use client";

import Link from "next/link";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { ConfirmDialog, StatusBadge } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Table } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { NativeSelect } from "@/components/ui/input";
import { taka, titleCase } from "@/lib/formatters";
import type { CateringPackage, Category, PackageStatus } from "@/lib/api";

const STATUSES: PackageStatus[] = ["DRAFT", "PUBLISHED", "ARCHIVED"];

interface PackagesTableProps {
  mode?: "manager" | "admin";
  packages: CateringPackage[];
  categories: Category[];
  /** Id of the package whose request is in flight (disables its controls). */
  busyId: string | null;
  onStatusChange: (pkg: CateringPackage, status: PackageStatus) => void;
  onToggleAvailability: (pkg: CateringPackage) => void;
  onDelete: (pkg: CateringPackage) => void;
}

export function PackagesTable({
  mode = "manager",
  packages,
  categories,
  busyId,
  onStatusChange,
  onToggleAvailability,
  onDelete,
}: PackagesTableProps) {
  const categoryName = (id: string) =>
    categories.find((category) => category._id === id)?.name ?? "Uncategorised";

  return (
    <Table>
      <thead>
        <tr>
          <th>Package</th>
          <th>Price / person</th>
          <th>Guests</th>
          <th>Status</th>
          <th>Available</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {packages.map((pkg) => {
          const busy = busyId === pkg._id;
          const available = pkg.availabilityStatus !== "UNAVAILABLE";

          return (
            <tr key={pkg._id}>
              <td>
                <div className="flex min-w-56 items-center gap-3">
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-lg border bg-muted">
                    <SafeImage src={pkg.images?.[0] ?? ""} alt="" sizes="48px" />
                  </span>
                  <span className="min-w-0 font-medium">
                    {pkg.name}
                    <span className="block truncate text-xs font-normal text-muted-foreground">
                      {categoryName(pkg.categoryId)} · {pkg.slug}
                    </span>
                  </span>
                </div>
              </td>
              <td className="whitespace-nowrap tabular-nums">{taka(pkg.pricePerPerson)}</td>
              <td className="whitespace-nowrap tabular-nums">
                {pkg.minimumGuests}–{pkg.maximumGuests}
              </td>
              <td>
                <div className="flex flex-col gap-1.5">
                  <StatusBadge status={(pkg.status ?? "DRAFT").toLowerCase()} />
                  <NativeSelect
                    aria-label={`Status for ${pkg.name}`}
                    className="h-8 min-w-32 text-xs"
                    value={pkg.status ?? "DRAFT"}
                    disabled={busy}
                    onChange={(event) =>
                      onStatusChange(pkg, event.target.value as PackageStatus)
                    }
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {titleCase(status.toLowerCase())}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              </td>
              <td>
                <Switch
                  checked={available}
                  disabled={busy}
                  aria-label={`Available: ${pkg.name}`}
                  onCheckedChange={() => onToggleAvailability(pkg)}
                />
              </td>
              <td>
                <div className="flex">
                  <Button asChild size="icon" variant="ghost">
                    <Link
                      href={`/packages/${pkg.slug}`}
                      aria-label={`View ${pkg.name}`}
                    >
                      <Eye />
                    </Link>
                  </Button>
                  <Button asChild size="icon" variant="ghost">
                    <Link
                      href={mode === "admin"
                        ? `/dashboard/admin/packages/${pkg._id}/edit`
                        : `/dashboard/manager/packages/${pkg._id}/edit`}
                      aria-label={`Edit ${pkg.name}`}
                    >
                      <Pencil />
                    </Link>
                  </Button>
                  <ConfirmDialog
                    destructive
                    title={`Delete ${pkg.name}?`}
                    description="This permanently removes the package through the API and cannot be undone."
                    confirmLabel="Delete"
                    trigger={
                      <Button size="icon" variant="ghost" aria-label={`Delete ${pkg.name}`}>
                        <Trash2 />
                      </Button>
                    }
                    onConfirm={() => onDelete(pkg)}
                  />
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}
