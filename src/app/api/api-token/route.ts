import { createHmac } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { auth, connectAuthDatabase } from "@/lib/auth";

export const runtime = "nodejs";

const TOKEN_LIFETIME_SECONDS = 5 * 60;
const TOKEN_ISSUER = "caterpro-web";
const TOKEN_AUDIENCE = "caterpro-api";
const PRIVATE_HEADERS = { "Cache-Control": "no-store, private" };

type Role = "customer" | "manager" | "admin";

const isRole = (value: unknown): value is Role =>
  value === "customer" || value === "manager" || value === "admin";

function signToken(userId: string, role: Role, sessionId: string, secret: string) {
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({
    sub: userId,
    sid: sessionId,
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
    return NextResponse.json({ message: "Forbidden" }, { status: 403, headers: PRIVATE_HEADERS });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    return NextResponse.json(
      { message: "API token signing requires a JWT_SECRET of at least 32 bytes" },
      { status: 503, headers: PRIVATE_HEADERS },
    );
  }

  try {
    await connectAuthDatabase();
  } catch {
    return NextResponse.json(
      { message: "Authentication service is unavailable" },
      { status: 503, headers: PRIVATE_HEADERS },
    );
  }

  try {
    const session = await auth.api.getSession({
      headers: request.headers,
      query: { disableCookieCache: true },
    });
    const user = session?.user;
    const sessionId = session?.session.id;
    const role = (user as { role?: unknown } | undefined)?.role;
    if (!user || !sessionId || !isRole(role)) {
      return NextResponse.json(
        { message: "Authentication required" },
        { status: 401, headers: PRIVATE_HEADERS },
      );
    }

    const token = signToken(user.id, role, sessionId, secret);
    return NextResponse.json(
      { token, expiresIn: TOKEN_LIFETIME_SECONDS },
      { headers: PRIVATE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { message: "Could not verify the current session" },
      { status: 401, headers: PRIVATE_HEADERS },
    );
  }
}
