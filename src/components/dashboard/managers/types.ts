export const DEFAULT_MANAGER_PASSWORD = "123456";
export const MANAGER_ROLE = "manager" as const;

export interface ManagerRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  phoneNumber: string;
  businessName: string;
  address: string;
  image: string;
  active: boolean;
  joined: string;
}

export interface BetterAuthListedUser {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  image?: string | null;
  banned?: boolean | null;
  createdAt?: Date | string | null;
  phoneNumber?: string | null;
  businessName?: string | null;
  address?: string | null;
}

export function mapAuthUserToManager(user: BetterAuthListedUser): ManagerRecord {
  const joined = user.createdAt
    ? new Date(user.createdAt).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role || MANAGER_ROLE,
    phoneNumber: user.phoneNumber ?? "",
    businessName: user.businessName ?? "",
    address: user.address ?? "",
    image: user.image ?? "",
    active: !user.banned,
    joined,
  };
}
