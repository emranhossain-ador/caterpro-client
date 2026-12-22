import { apiRequest } from "./client";

export type ManagerProfile = {
  _id: string;
  userId: string;
  businessName: string;
  businessDescription?: string;
  businessEmail?: string;
  businessPhone?: string;
  businessAddress?: string;
  businessLogo?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateManagerProfileInput = {
  userId: string;
  businessName: string;
  businessDescription?: string;
  businessEmail?: string;
  businessPhone?: string;
  businessAddress?: string;
  businessLogo?: string;
};

export type UpdateManagerProfileInput = Partial<
  Omit<CreateManagerProfileInput, "userId">
>;

export function createManagerProfile(input: CreateManagerProfileInput) {
  return apiRequest<ManagerProfile>("/manager-profiles", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getAllManagerProfiles() {
  return apiRequest<ManagerProfile[]>("/manager-profiles");
}

export function getManagerProfileById(id: string) {
  return apiRequest<ManagerProfile>(`/manager-profiles/${id}`);
}

/** Loads the manager profile that belongs to a Better Auth user (404 when none exists yet). */
export function getManagerProfileByUserId(userId: string) {
  return apiRequest<ManagerProfile>(
    `/manager-profiles/user/${encodeURIComponent(userId)}`,
  );
}

export function updateManagerProfile(
  id: string,
  input: UpdateManagerProfileInput,
) {
  return apiRequest<ManagerProfile>(`/manager-profiles/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteManagerProfile(id: string) {
  return apiRequest<ManagerProfile>(`/manager-profiles/${id}`, {
    method: "DELETE",
  });
}
