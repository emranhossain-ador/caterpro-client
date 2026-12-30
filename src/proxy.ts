import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { auth } from "@/lib/auth";
import { getAuthenticatedLanding, isRole } from "@/lib/auth-routes";
import type { Role } from "@/types";

const DASHBOARD_GUARDS: { prefix: string; allowedRole: Role }[] = [
  { prefix: "/dashboard/admin", allowedRole: "admin" },
  { prefix: "/dashboard/manager", allowedRole: "manager" },
  { prefix: "/dashboard/customer", allowedRole: "customer" },
];

const AUTH_ROUTES = new Set(["/login", "/register"]);
const PRIVATE_CACHE_CONTROL = "private, no-store, max-age=0, must-revalidate";

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function isBookingRoute(pathname: string): boolean {
  return /^\/packages\/[^/]+\/book\/?$/.test(pathname);
}

function noStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", PRIVATE_CACHE_CONTROL);
  return response;
}

function redirectToLogin(request: NextRequest): NextResponse {
  const loginUrl = new URL("/login", request.url);
  const nextPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  loginUrl.searchParams.set("next", nextPath);
  return noStore(NextResponse.redirect(loginUrl));
}

async function getVerifiedRole(request: NextRequest): Promise<Role | null> {
  // Avoid a database lookup for guests; the cookie is only a hint, never proof.
  if (!getSessionCookie(request)) return null;

  try {
    // Bypass Better Auth's optional cookie cache so ban/role/session revocations
    // are reflected immediately by route authorization.
    const session = await auth.api.getSession({
      headers: request.headers,
      query: { disableCookieCache: true },
    });
    if (!session?.user) return null;

    const rawRole = (session.user as { role?: unknown }).role;
    return isRole(rawRole) ? rawRole : null;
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

  // Logged-in users visiting /login or /register go to their own role home.
  if (isAuthPage) {
    if (role) {
      return noStore(NextResponse.redirect(new URL(getAuthenticatedLanding(role), request.url)));
    }
    return noStore(NextResponse.next());
  }

  // Protected routes require an active, database-verified Better Auth session.
  if (!role) return redirectToLogin(request);

  // Exact /dashboard sends each role to their own dashboard home.
  if (pathname === "/dashboard" || pathname === "/dashboard/") {
    return noStore(NextResponse.redirect(new URL(getAuthenticatedLanding(role), request.url)));
  }

  // Enforce strict role separation on every dashboard subtree.
  for (const guard of DASHBOARD_GUARDS) {
    if (matchesPrefix(pathname, guard.prefix)) {
      if (guard.allowedRole !== role) {
        return noStore(NextResponse.redirect(new URL("/unauthorized", request.url)));
      }
      return noStore(NextResponse.next());
    }
  }

  // Only customers can enter the package booking flow.
  if (isBooking && role !== "customer") {
    return noStore(NextResponse.redirect(new URL("/unauthorized", request.url)));
  }

  return noStore(NextResponse.next());
}

export const config = {
  matcher: ["/dashboard/:path*", "/packages/:id/book", "/login", "/register"],
};
