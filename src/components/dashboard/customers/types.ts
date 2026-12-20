import type { Role } from "@/types";

export const CUSTOMER_ROLE: Role = "customer";

export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  role: Role;
  phoneNumber: string;
  address: string;
  image: string;
  active: boolean;
  joined: string;
}

export interface BetterAuthListedCustomer {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  image?: string | null;
  banned?: boolean | null;
  createdAt?: Date | string | null;
  phoneNumber?: string | null;
  address?: string | null;
}

function normalizeRole(value?: string | null): Role {
  if (value === "admin" || value === "manager" || value === "customer") {
    return value;
  }
  return "customer";
}

export function mapAuthUserToCustomer(user: BetterAuthListedCustomer): CustomerRecord {
  const joined = user.createdAt
    ? new Date(user.createdAt).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: normalizeRole(user.role),
    phoneNumber: user.phoneNumber ?? "",
    address: user.address ?? "",
    image: user.image ?? "",
    active: !user.banned,
    joined,
  };
}
