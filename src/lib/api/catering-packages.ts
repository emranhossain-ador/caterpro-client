import { ApiRequestError, apiBaseUrl, apiRequest } from "./client";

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
  /** Minutes blocked before each event start for preparation. */
  preparationBufferMinutes?: number;
  /** Minutes blocked after each event end for cleanup. */
  cleanupBufferMinutes?: number;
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
  preparationBufferMinutes?: number;
  cleanupBufferMinutes?: number;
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

export type PackageAvailability = {
  available: boolean;
  message: string;
};

/**
 * Checks whether a package is free for the given date/time slot.
 * Uses a dedicated fetch because this endpoint answers with
 * { success, available, message } instead of the usual { data } envelope.
 */
export async function checkPackageAvailability(
  packageId: string,
  date: string,
  startTime: string,
  endTime: string,
): Promise<PackageAvailability> {
  const query = new URLSearchParams({ date, startTime, endTime });
  const response = await fetch(
    `${apiBaseUrl()}/api/v1/catering-packages/${encodeURIComponent(packageId)}/availability?${query.toString()}`,
    { headers: { Accept: "application/json" }, cache: "no-store" },
  );
  const body = (await response.json().catch(() => null)) as {
    success?: boolean;
    available?: boolean;
    message?: string;
  } | null;
  if (!response.ok || !body || typeof body.available !== "boolean") {
    throw new ApiRequestError(
      response.status || 500,
      body?.message ?? "Unable to check package availability right now",
    );
  }
  return { available: body.available, message: body.message ?? "" };
}

export type PackageReservedSlot = {
  eventTime: string;
  eventEndTime?: string;
  bookingStatus: "PENDING" | "CONFIRMED" | "PREPARATION" | "IN_PROGRESS";
};

/** Returns reserved event times for a package/date without exposing customer data. */
export async function getPackageReservedSlots(
  packageId: string,
  date: string,
): Promise<PackageReservedSlot[]> {
  const query = new URLSearchParams({ date });
  const response = await fetch(
    `${apiBaseUrl()}/api/v1/catering-packages/${encodeURIComponent(packageId)}/schedule?${query.toString()}`,
    { headers: { Accept: "application/json" }, cache: "no-store" },
  );
  const body = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: PackageReservedSlot[];
    message?: string;
  } | null;
  if (!response.ok || !body || !Array.isArray(body.data)) {
    throw new ApiRequestError(
      response.status || 500,
      body?.message ?? "Unable to load reserved package times right now",
    );
  }
  return body.data;
}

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
