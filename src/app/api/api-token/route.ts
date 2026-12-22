import { createHmac } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export const runtime = "nodejs";

const TOKEN_LIFETIME_SECONDS = 5 * 60;
const TOKEN_ISSUER = "caterpro-web";
const TOKEN_AUDIENCE = "caterpro-api";
const isRole = (value: unknown): value is "customer" | "manager" | "admin" =>
  value === "customer" || value === "manager" || value === "admin";

function signToken(userId: string, role: "customer" | "manager" | "admin", secret: string) {
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({
    sub: userId,
    role,
    iss: TOKEN_ISSUER,
    aud: TOKEN_AUDIENCE,
    iat: now,
    exp: now + TOKEN_LIFETIME_SECONDS,
  })}`;
  const signature = createHmac("sha256", secret).update(unsigned).digest("base64url");
  return `${unsigned}.${signature}`;
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return NextResponse.json({ message: "API token signing is not configured" }, { status: 503 });
  }

  try {
    const session = await auth.api.getSession({ headers: request.headers });
    const user = session?.user;
    const role = (user as { role?: unknown } | undefined)?.role;
    if (!user || !isRole(role)) {
      return NextResponse.json({ message: "Authentication required" }, { status: 401 });
    }

    const token = signToken(user.id, role, secret);
    return NextResponse.json(
      { token, expiresIn: TOKEN_LIFETIME_SECONDS },
      { headers: { "Cache-Control": "no-store, private" } },
    );
  } catch {
    return NextResponse.json({ message: "Could not issue API token" }, { status: 401 });
  }
}
