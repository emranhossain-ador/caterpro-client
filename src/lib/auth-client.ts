import { adminClient, inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { auth } from "./auth";
import { ac, roles } from "./permissions";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_BASE_URL as string,
  plugins: [
    inferAdditionalFields<typeof auth>(),
    adminClient({ ac, roles }),
  ],
});

export const {
  signUp,
  signIn,
  signOut,
  useSession,
} = authClient;
