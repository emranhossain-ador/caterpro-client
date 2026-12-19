
import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { auth } from "./auth";


export const authClient = createAuthClient({
    baseURL: process.env.NEXT_PUBLIC_BASE_URL as string,
    plugins: [inferAdditionalFields<typeof auth>()],
});

export const {
    signUp,
    signIn,
    signOut,
    useSession,
} = authClient