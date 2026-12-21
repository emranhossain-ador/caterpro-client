import { apiRequest } from "./client";

export type PackageStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type AvailabilityStatus = "AVAILABLE" | "UNAVAILABLE";

export type CateringMenuItem = {
  name: string;
  description?: string;
  category?: string;
  image?: string;
  isVegetarian?: boolean;
  isAvailable?: boolean;
};

/** A package as stored by the Express API (api/src/modules/cateringPackage). */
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
  menuItems?: CateringMenuItem[];
  features?: string[];
  isFeatured?: boolean;
  availabilityStatus?: AvailabilityStatus;
  status?: PackageStatus;
  createdAt?: string;
  updatedAt?: string;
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
  menuItems?: CateringMenuItem[];
  features?: string[];
  isFeatured?: boolean;
  availabilityStatus?: AvailabilityStatus;
  status?: PackageStatus;
};

export type UpdateCateringPackageInput = Partial<CreateCateringPackageInput>;

export function getCateringPackages() {
  return apiRequest<CateringPackage[]>("/catering-packages");
}

export function getCateringPackageById(id: string) {
  return apiRequest<CateringPackage>(`/catering-packages/${encodeURIComponent(id)}`);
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
