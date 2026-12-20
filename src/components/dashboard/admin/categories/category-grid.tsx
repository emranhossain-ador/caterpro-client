"use client";

import { EmptyState } from "@/components/shared/common";
import { Skeleton } from "@/components/ui/card";
import type { Category } from "@/lib/api";
import { CategoryCard } from "./category-card";

interface CategoryGridProps {
  categories: Category[];
  loading: boolean;
  busyId?: string | null;
  onUpdated: (category: Category) => void;
  onDelete: (category: Category) => void;
  onToggleActive: (category: Category, active: boolean) => void;
}

export function CategoryGrid({ categories, loading, busyId, onUpdated, onDelete, onToggleActive }: CategoryGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
        <Skeleton className="h-56" />
        <Skeleton className="h-56" />
        <Skeleton className="h-56" />
      </div>
    );
  }

  if (!categories.length) {
    return <EmptyState title="No categories" text="Create the first category." />;
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {categories.map((category) => (
        <CategoryCard
          key={category._id}
          category={category}
          busy={busyId === category._id}
          onUpdated={onUpdated}
          onDelete={onDelete}
          onToggleActive={onToggleActive}
        />
      ))}
    </div>
  );
}
