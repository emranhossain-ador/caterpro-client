"use client";

import { Layers, ToggleLeft, ToggleRight } from "lucide-react";
import { StatCard } from "@/components/shared/common";
import type { Category } from "@/lib/api";

interface CategoriesStatsProps {
  categories: Category[];
}

export function CategoriesStats({ categories }: CategoriesStatsProps) {
  const total = categories.length;
  const active = categories.filter((c) => c.isActive !== false).length;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard label="Total Categories" value={total} icon={Layers} />
      <StatCard label="Active" value={active} icon={ToggleRight} />
      <StatCard label="Inactive" value={total - active} icon={ToggleLeft} />
    </div>
  );
}
