import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { auth } from "@/lib/auth";

type Role = "customer" | "manager" | "admin";

const ROLE_HOME: Record<Role, string> = {
  customer: "/dashboard/customer",
  manager: "/dashboard/manager",
  admin: "/dashboard/admin",
};

const DASHBOARD_GUARDS: { prefix: string; allowedRoles: Role[] }[] = [
  { prefix: "/dashboard/admin", allowedRoles: ["admin"] },
  { prefix: "/dashboard/manager", allowedRoles: ["manager"] },
  { prefix: "/dashboard/customer", allowedRoles: ["customer"] },
];

const AUTH_ROUTES = new Set(["/login", "/register"]);

function isValidRole(value: unknown): value is Role {
  return value === "customer" || value === "manager" || value === "admin";
}

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function isBookingRoute(pathname: string): boolean {
  return /^\/packages\/[^/]+\/book\/?$/.test(pathname);
}

function redirectToLogin(request: NextRequest): NextResponse {
  const loginUrl = new URL("/login", request.url);
  const nextPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  loginUrl.searchParams.set("next", nextPath);
  return NextResponse.redirect(loginUrl);
}

async function getVerifiedRole(request: NextRequest): Promise<Role | null> {
  // Fast cookie pre-check avoids unnecessary DB lookups for guests.
  if (!getSessionCookie(request)) return null;

  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });
    if (!session?.user) return null;

    const rawRole = (session.user as { role?: unknown }).role;
    return isValidRole(rawRole) ? rawRole : null;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthPage = AUTH_ROUTES.has(pathname);
  const isDashboard = matchesPrefix(pathname, "/dashboard");
  const isBooking = isBookingRoute(pathname);

  if (!isAuthPage && !isDashboard && !isBooking) {
    return NextResponse.next();
  }

  const role = await getVerifiedRole(request);

  // Logged-in users visiting /login or /register go to their own dashboard.
  if (isAuthPage) {
    if (role) {
      return NextResponse.redirect(new URL(ROLE_HOME[role], request.url));
    }
    return NextResponse.next();
  }

  // Protected routes require a valid Better Auth session.
  if (!role) {
    return redirectToLogin(request);
  }

  // Exact /dashboard sends each role to its own dashboard home.
  if (pathname === "/dashboard" || pathname === "/dashboard/") {
    return NextResponse.redirect(new URL(ROLE_HOME[role], request.url));
  }

  // Enforce strict role-based access per dashboard area.
  for (const guard of DASHBOARD_GUARDS) {
    if (matchesPrefix(pathname, guard.prefix)) {
      if (!guard.allowedRoles.includes(role)) {
        return NextResponse.redirect(new URL("/unauthorized", request.url));
      }
      return NextResponse.next();
    }
  }

  // Only customers can access package booking flow.
  if (isBooking && role !== "customer") {
    return NextResponse.redirect(new URL("/unauthorized", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/packages/:id/book", "/login", "/register"],
};
