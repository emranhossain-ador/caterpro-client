import type { CateringPackage } from "@/types";

export interface PackageQuery {
  search?: string; category?: string; maxPrice?: number; sort?: "" | "asc" | "desc"; page?: number; pageSize?: number;
}

export const isPublic = (p: CateringPackage) => p.visible && p.available;

/** Replace the body with GET /api/packages?search=&category=&maxPrice=&sort=&page= */
export function queryPackages(all: CateringPackage[], q: PackageQuery) {
  const term = q.search?.trim().toLowerCase() ?? "";
  const list = all.filter(
    (p) =>
      (!term || `${p.name} ${p.description}`.toLowerCase().includes(term)) &&
      (!q.category || p.categoryId === q.category) &&
      (!q.maxPrice || p.price <= q.maxPrice),
  );
  if (q.sort) list.sort((a, b) => (q.sort === "asc" ? a.price - b.price : b.price - a.price));
  const pageSize = q.pageSize ?? 6;
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  const page = Math.min(q.page ?? 1, pages);
  return { items: list.slice((page - 1) * pageSize, page * pageSize), total: list.length, pages, page };
}
