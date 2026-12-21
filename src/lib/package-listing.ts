import {
  ApiRequestError,
  getCategories,
  getPublicCateringPackages,
  type PublicCateringPackageFilters,
  type PublicCateringPackagesResult,
} from "@/lib/api";
import type { Category } from "@/lib/api";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: SearchParams[string]) {
  return Array.isArray(value) ? value[0] : value;
}

function numberParam(value: string | undefined, min: number) {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= min ? parsed : undefined;
}

export async function loadPublishedPackageListing(params: SearchParams) {
  const rawSort = first(params.sort);
  const filters: PublicCateringPackageFilters = {
    search: first(params.search)?.trim() ?? "",
    categoryId: first(params.category) ?? "",
    minPrice: numberParam(first(params.minPrice), 0),
    maxPrice: numberParam(first(params.maxPrice), 0),
    sort: rawSort === "asc" || rawSort === "desc" ? rawSort : undefined,
    page: numberParam(first(params.page), 1) ?? 1,
    pageSize: 9,
  };

  const emptyResults: PublicCateringPackagesResult = {
    items: [],
    total: 0,
    page: filters.page ?? 1,
    pageSize: 9,
    totalPages: 0,
  };

  const [categoryResult, packageResult] = await Promise.allSettled([
    getCategories(),
    getPublicCateringPackages(filters),
  ]);
  const categories: Category[] = categoryResult.status === "fulfilled"
    ? categoryResult.value.filter((category) => category.isActive)
    : [];
  const results = packageResult.status === "fulfilled" ? packageResult.value : emptyResults;
  const error = packageResult.status === "rejected"
    ? packageResult.reason instanceof ApiRequestError
      ? packageResult.reason.message
      : "Unable to reach the API. Please try again."
    : "";

  return { filters, categories, results, error };
}
