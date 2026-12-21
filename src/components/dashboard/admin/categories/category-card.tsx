"use client";

import { Trash2 } from "lucide-react";
import { ConfirmDialog, StatusBadge } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import type { Category } from "@/lib/api";
import { EditCategoryDialog } from "./edit-category-dialog";

interface CategoryCardProps {
  category: Category;
  /** Id of the category whose status request is in flight (disables its switch). */
  busy?: boolean;
  onUpdated: (category: Category) => void;
  onDelete: (category: Category) => void;
  onToggleActive: (category: Category, active: boolean) => void;
}

export function CategoryCard({ category, busy, onUpdated, onDelete, onToggleActive }: CategoryCardProps) {
  const active = category.isActive !== false;

  return (
    <Card className="overflow-hidden p-0">
      <div className="relative h-36 shrink-0">
        <SafeImage src={category.image ?? ""} alt={category.name} />
      </div>
      <div className="p-4 relative z-10 bg-card">
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-semibold">{category.name}</h2>
          <StatusBadge status={active ? "active" : "inactive"} />
        </div>
        {category.description ? (
          <p className="mt-1 text-sm text-muted-foreground">{category.description}</p>
        ) : null}
        <p className="mt-2 text-xs text-gold-ink">{category.slug}</p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Switch
              checked={active}
              disabled={busy}
              aria-label={`Active: ${category.name}`}
              onCheckedChange={(next) => onToggleActive(category, next)}
            />
            {active ? "Active" : "Inactive"}
          </label>
          <div className="flex flex-wrap justify-end gap-2">
            <EditCategoryDialog category={category} onUpdated={onUpdated} />
            <ConfirmDialog
              destructive
              title={`Delete ${category.name}?`}
              description="This permanently removes the category through the API and cannot be undone."
              confirmLabel="Delete"
              trigger={
                <Button variant="outline" size="sm" aria-label={`Delete ${category.name}`}>
                  <Trash2 />
                  Delete
                </Button>
              }
              onConfirm={() => void onDelete(category)}
            />
          </div>
        </div>
      </div>
    </Card>
  );
}
