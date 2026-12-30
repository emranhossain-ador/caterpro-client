import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin } from "better-auth/plugins/admin";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { ac, roles } from "./permissions";
import { isValidPassword, PASSWORD_POLICY_MESSAGE } from "./password-policy";

const mongoUrl = process.env.MONGO_DB_URL;
if (!mongoUrl) {
    throw new Error("MONGO_DB_URL is required for Better Auth");
}

const authSecret = process.env.BETTER_AUTH_SECRET;
if (!authSecret || Buffer.byteLength(authSecret, "utf8") < 32) {
    throw new Error("BETTER_AUTH_SECRET must contain at least 32 bytes of cryptographically random material");
}

const authBaseURL = process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_BASE_URL;
const trustedOrigins = (
    process.env.BETTER_AUTH_TRUSTED_ORIGINS
    ?? authBaseURL
    ?? (process.env.NODE_ENV === "production" ? "" : "http://localhost:3000,http://127.0.0.1:3000")
)
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);

if (process.env.NODE_ENV === "production" && !authBaseURL) {
    throw new Error("BETTER_AUTH_URL or NEXT_PUBLIC_BASE_URL must be configured in production");
}

const passwordFieldByPath: Record<string, string> = {
    "/sign-up/email": "password",
    "/change-password": "newPassword",
    "/reset-password": "newPassword",
    "/set-password": "newPassword",
    "/admin/create-user": "password",
    "/admin/set-user-password": "newPassword",
};

const enforcePasswordPolicy = createAuthMiddleware(async (ctx) => {
    const passwordField = passwordFieldByPath[ctx.path];
    if (!passwordField) return;

    const body = ctx.body as Record<string, unknown> | undefined;
    const password = body?.[passwordField];
    // Let Better Auth's endpoint schema report missing/non-string fields. This
    // middleware adds the shared format rule before any password is persisted.
    if (password !== undefined && !isValidPassword(password)) {
        throw new APIError("BAD_REQUEST", {
            message: PASSWORD_POLICY_MESSAGE,
            code: "INVALID_PASSWORD",
        });
    }
});

type MongoCache = {
    client?: MongoClient;
    connectPromise?: Promise<MongoClient>;
};

const globalForMongo = globalThis as typeof globalThis & {
    caterProAuthMongo?: MongoCache;
};
const mongoCache = globalForMongo.caterProAuthMongo ??= {};
const client = mongoCache.client ??= new MongoClient(mongoUrl);
const db = client.db('caterprodb');

export async function connectAuthDatabase(): Promise<void> {
    if (!mongoCache.connectPromise) {
        mongoCache.connectPromise = client.connect().catch((error: unknown) => {
            mongoCache.connectPromise = undefined;
            throw error;
        });
    }

    await mongoCache.connectPromise;
}

export const auth = betterAuth({
    baseURL: authBaseURL,
    trustedOrigins,
    hooks: { before: enforcePasswordPolicy },
    emailAndPassword: {
        enabled: true,
        minPasswordLength: 6,
        maxPasswordLength: 15
    },
    database: mongodbAdapter(db, {
        client,
    }),
    socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        },
    },
    plugins: [
        admin({
            defaultRole: "customer",
            adminRoles: ["admin"],
            ac,
            roles,
        }),
    ],
    user: {
        additionalFields: {
            role: {
                type: "string",
                input: false,
                defaultValue: 'customer'
            },
            address: {
                type: "string",
                input: true,
                required: false,
            },
            phoneNumber: {
                type: "string",
                input: true,
                required: false,
            },
            businessName: {
                type: "string",
                input: true,
                required: false,
            },
        }
    }
});