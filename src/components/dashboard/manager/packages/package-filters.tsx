"use client";

import { SearchInput } from "@/components/shared/common";
import { NativeSelect } from "@/components/ui/input";
import type { Category } from "@/lib/api";

interface PackageFiltersProps {
  search: string;
  onSearch: (value: string) => void;
  categoryId: string;
  onCategoryId: (value: string) => void;
  status: string;
  onStatus: (value: string) => void;
  categories: Category[];
}

export function PackageFilters({
  search,
  onSearch,
  categoryId,
  onCategoryId,
  status,
  onStatus,
  categories,
}: PackageFiltersProps) {
  return (
    <div className="flex flex-wrap gap-3">
      <SearchInput
        value={search}
        onChange={onSearch}
        placeholder="Search packages"
        className="basis-56"
      />
      <NativeSelect
        aria-label="Category"
        className="w-auto"
        value={categoryId}
        onChange={(event) => onCategoryId(event.target.value)}
      >
        <option value="">All categories</option>
        {categories.map((category) => (
          <option key={category._id} value={category._id}>
            {category.name}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect
        aria-label="Status"
        className="w-auto"
        value={status}
        onChange={(event) => onStatus(event.target.value)}
      >
        <option value="">Any status</option>
        <option value="DRAFT">Draft</option>
        <option value="PUBLISHED">Published</option>
        <option value="ARCHIVED">Archived</option>
      </NativeSelect>
    </div>
  );
}
