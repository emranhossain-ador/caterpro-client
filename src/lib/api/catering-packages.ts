import { apiRequest } from "./client";

export type PackageStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type AvailabilityStatus = "AVAILABLE" | "UNAVAILABLE";

/** A package as stored by the Express API (api/src/modules/cateringPackage). */
export type PopulatedMenuItemReference = {
  _id: string;
  name?: string;
  description?: string;
  image?: string;
  category?: string;
};

export type PopulatedPackageCategory = {
  _id: string;
  name: string;
  slug: string;
};

export type PopulatedPackageManager = {
  _id: string;
  businessName: string;
  businessDescription?: string;
  businessPhone?: string;
  businessAddress?: string;
  businessLogo?: string;
};

export type CateringPackage = {
  _id: string;
  managerId: string;
  categoryId: string;
  name: string;
  slug: string;
  description?: string;
  images?: string[];
  pricePerPerson: number;
  minimumGuests: number;
  maximumGuests: number;
  estimatedPreparationTime: number;
  menuItems?: (string | PopulatedMenuItemReference)[];
  features?: string[];
  isFeatured?: boolean;
  availabilityStatus?: AvailabilityStatus;
  status?: PackageStatus;
  createdAt?: string;
  updatedAt?: string;
};

export type CateringPackageDetails = Omit<CateringPackage, "categoryId" | "managerId" | "menuItems"> & {
  categoryId: string | PopulatedPackageCategory;
  managerId: string | PopulatedPackageManager;
  menuItems?: PopulatedMenuItemReference[];
};

export type CreateCateringPackageInput = {
  /** ManagerProfile _id (not the Better Auth user id). */
  managerId: string;
  categoryId: string;
  name: string;
  slug?: string;
  description?: string;
  images?: string[];
  pricePerPerson: number;
  minimumGuests: number;
  maximumGuests: number;
  estimatedPreparationTime: number;
  menuItems?: string[];
  features?: string[];
  isFeatured?: boolean;
  availabilityStatus?: AvailabilityStatus;
  status?: PackageStatus;
};

export type UpdateCateringPackageInput = Partial<CreateCateringPackageInput>;

export type PublicCateringPackage = Omit<CateringPackage, "categoryId"> & {
  categoryId: string | PopulatedPackageCategory;
};

export type PublicCateringPackageFilters = {
  search?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  featuredOnly?: boolean;
  sort?: "asc" | "desc";
  page?: number;
  pageSize?: number;
};

export type PublicCateringPackagesResult = {
  items: PublicCateringPackage[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export function getPublicCateringPackages(filters: PublicCateringPackageFilters = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  const suffix = query.toString();
  return apiRequest<PublicCateringPackagesResult>(
    `/catering-packages/public${suffix ? `?${suffix}` : ""}`,
  );
}

export function getCateringPackages() {
  return apiRequest<CateringPackage[]>("/catering-packages");
}

export function getCateringPackageById(id: string) {
  return apiRequest<CateringPackage>(`/catering-packages/${encodeURIComponent(id)}`);
}

export function getCateringPackageBySlug(slug: string) {
  return apiRequest<CateringPackageDetails>(
    `/catering-packages/slug/${encodeURIComponent(slug)}`,
  );
}

export function createCateringPackage(input: CreateCateringPackageInput) {
  return apiRequest<CateringPackage>("/catering-packages", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateCateringPackage(id: string, input: UpdateCateringPackageInput) {
  return apiRequest<CateringPackage>(`/catering-packages/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteCateringPackage(id: string) {
  return apiRequest<CateringPackage>(`/catering-packages/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
