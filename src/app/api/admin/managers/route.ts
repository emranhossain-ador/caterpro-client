import { NextResponse } from "next/server";
import { z } from "zod";
import { auth, connectAuthDatabase } from "@/lib/auth";
import { isValidPassword, PASSWORD_POLICY_MESSAGE } from "@/lib/password-policy";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store, private" };

const createManagerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter the manager's full name"),
    email: z.string().trim().email("Enter a valid email address"),
    phoneNumber: z
      .string()
      .trim()
      .regex(/^((\+?88)?01\d{3}-?\d{6})$/, "Enter a valid Bangladeshi mobile number"),
    address: z.string().trim().max(200, "Keep address under 200 characters"),
    password: z.string().refine(isValidPassword, PASSWORD_POLICY_MESSAGE),
    confirmPassword: z.string().min(1, "Confirm the password"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

function errorResponse(error: unknown) {
  const candidate = error as { statusCode?: unknown; message?: unknown } | null;
  const status = typeof candidate?.statusCode === "number"
    && candidate.statusCode >= 400
    && candidate.statusCode < 500
    ? candidate.statusCode
    : 500;
  const message = status < 500 && typeof candidate?.message === "string"
    ? candidate.message
    : "Could not create the Manager account. Please try again.";

  return NextResponse.json({ success: false, message }, { status, headers: NO_STORE });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json(
      { success: false, message: "Forbidden" },
      { status: 403, headers: NO_STORE },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request body" },
      { status: 400, headers: NO_STORE },
    );
  }

  const parsed = createManagerSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      {
        success: false,
        message: issue?.message ?? "Invalid Manager account details",
        field: issue?.path[0],
      },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    await connectAuthDatabase();
    const values = parsed.data;
    // Better Auth enforces admin permissions and hashes the credential password
    // before saving it. The role is fixed here; it is never accepted from the client.
    const result = await auth.api.createUser({
      headers: request.headers,
      body: {
        name: values.name,
        email: values.email,
        password: values.password,
        role: "manager",
        data: {
          phoneNumber: values.phoneNumber,
          address: values.address || "Dhaka",
        },
      },
    });

    const user = result.user as typeof result.user & {
      role?: string;
      banned?: boolean | null;
      phoneNumber?: string | null;
      businessName?: string | null;
      address?: string | null;
    };

    // Return only public user fields; never return the password or credential hash.
    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          image: user.image,
          banned: user.banned,
          createdAt: user.createdAt,
          phoneNumber: user.phoneNumber,
          businessName: user.businessName,
          address: user.address,
        },
      },
    }, { headers: NO_STORE });
  } catch (error) {
    return errorResponse(error);
  }
}
