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
  const categorySlug = first(params.category) ?? "";
  const rawFilters: PublicCateringPackageFilters = {
    search: first(params.search)?.trim() ?? "",
    minPrice: numberParam(first(params.minPrice), 0),
    maxPrice: numberParam(first(params.maxPrice), 0),
    sort: rawSort === "asc" || rawSort === "desc" ? rawSort : undefined,
    page: numberParam(first(params.page), 1) ?? 1,
    pageSize: 9,
  };

  const emptyResults: PublicCateringPackagesResult = {
    items: [],
    total: 0,
    page: rawFilters.page ?? 1,
    pageSize: 9,
    totalPages: 0,
  };

  const categoryResult = await getCategories().then(
    (value) => ({ value, error: "" }),
    (reason: unknown) => ({
      value: [] as Category[],
      error: reason instanceof ApiRequestError
        ? reason.message
        : "Unable to load catering categories.",
    }),
  );
  const categories = categoryResult.value.filter((category) => category.isActive);
  const selectedCategory = categories.find((category) => category.slug === categorySlug);
  const filters: PublicCateringPackageFilters = {
    ...rawFilters,
    categoryId: categorySlug
      ? selectedCategory?._id ?? "000000000000000000000000"
      : "",
  };

  const packageResult = await getPublicCateringPackages(filters).then(
    (value) => ({ value, error: "" }),
    (reason: unknown) => ({
      value: emptyResults,
      error: reason instanceof ApiRequestError
        ? reason.message
        : "Unable to reach the API. Please try again.",
    }),
  );

  return {
    filters,
    categorySlug,
    categories,
    results: packageResult.value,
    error: packageResult.error || categoryResult.error,
  };
}
