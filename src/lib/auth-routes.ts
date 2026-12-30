import { HOME_FOR } from "@/lib/constants";
import type { Role } from "@/types";

const INTERNAL_ORIGIN = "https://caterpro.invalid";

export function isRole(value: unknown): value is Role {
  return value === "customer" || value === "manager" || value === "admin";
}

/**
 * Resolves a post-authentication destination without trusting a client-supplied URL.
 * Protected-route return paths are honored only for the signed-in role; customer
 * booking requests are the only non-dashboard private flow allowed as a return path.
 */
export function getAuthenticatedLanding(role: Role, requestedNext?: string): string {
  const home = HOME_FOR[role];
  if (!requestedNext || !requestedNext.startsWith("/") || requestedNext.startsWith("//")) {
    return home;
  }

  try {
    const target = new URL(requestedNext, INTERNAL_ORIGIN);
    if (target.origin !== INTERNAL_ORIGIN) return home;

    const ownDashboard = home;
    if (target.pathname === ownDashboard || target.pathname.startsWith(`${ownDashboard}/`)) {
      return `${target.pathname}${target.search}`;
    }

    if (role === "customer" && /^\/packages\/[^/]+\/book\/?$/.test(target.pathname)) {
      return `${target.pathname}${target.search}`;
    }
  } catch {
    // Fall through to the role's dashboard for malformed return paths.
  }

  return home;
}
