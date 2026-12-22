import { apiRequest } from "./client";
import type { CateringPackage } from "./catering-packages";

export type SavedCateringPackage = Omit<CateringPackage, "categoryId"> & {
  categoryId: string | { _id: string; name: string };
};

export type SavedPackageRecord = {
  _id: string;
  userId: string;
  packageId: string | SavedCateringPackage | null;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateSavedPackageInput = {
  userId: string;
  packageId: string;
};

export function getSavedPackagesByUserId(userId: string) {
  return apiRequest<SavedPackageRecord[]>(
    `/saved-packages/user/${encodeURIComponent(userId)}`,
  );
}

export function createSavedPackage(input: CreateSavedPackageInput) {
  return apiRequest<SavedPackageRecord>("/saved-packages", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function deleteSavedPackageForUser(userId: string, packageId: string) {
  return apiRequest<SavedPackageRecord>(
    `/saved-packages/user/${encodeURIComponent(userId)}/package/${encodeURIComponent(packageId)}`,
    { method: "DELETE" },
  );
}
