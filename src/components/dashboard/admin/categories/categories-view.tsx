"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, SearchInput } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import {
  ApiRequestError,
  deleteCategory,
  getCategories,
  updateCategory,
  type Category,
} from "@/lib/api";
import { AddCategoryDialog } from "./add-category-dialog";
import { CategoriesStats } from "./categories-stats";
import { CategoryGrid } from "./category-grid";

export function CategoriesView() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadCategories = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const list = await getCategories();
      setCategories(list);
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
  }, []);

  useEffect(() => {
    void loadCategories(false);
  }, [loadCategories]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return categories;
    return categories.filter((category) =>
      `${category.name} ${category.slug} ${category.description ?? ""}`.toLowerCase().includes(term),
    );
  }, [categories, search]);

  function handleCreated(category: Category) {
    setCategories((prev) => [category, ...prev.filter((item) => item._id !== category._id)]);
  }

  function handleUpdated(updated: Category) {
    setCategories((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
  }

  async function handleDelete(category: Category) {
    try {
      await deleteCategory(category._id);
      setCategories((prev) => prev.filter((item) => item._id !== category._id));
      toast.success("Category deleted", { description: category.name });
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : "Unable to reach the API. Please try again.";
      toast.error("Could not delete category", { description: message });
    }
  }

  async function handleToggleActive(category: Category, active: boolean) {
    setBusyId(category._id);
    try {
      const updated = await updateCategory(category._id, { isActive: active });
      setCategories((prev) =>
        prev.map((item) => (item._id === updated._id ? { ...item, ...updated } : item)),
      );
      toast.success(`${updated.name ?? category.name} is now ${active ? "active" : "inactive"}`);
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : "Unable to reach the API. Please try again.";
      toast.error("Could not update status", { description: message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Categories"
        description="Create categories through the API and use them to organise packages."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => void loadCategories(true)}
              disabled={loading || refreshing}
            >
              <RefreshCw className={refreshing ? "animate-spin" : ""} />
              Refresh
            </Button>
            <AddCategoryDialog onCreated={handleCreated} />
          </div>
        }
      />

      <CategoriesStats categories={categories} />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search by name or slug"
        className="max-w-sm"
      />

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <CategoryGrid
        categories={filtered}
        loading={loading}
        busyId={busyId}
        onUpdated={handleUpdated}
        onDelete={handleDelete}
        onToggleActive={handleToggleActive}
      />
    </div>
  );
}
