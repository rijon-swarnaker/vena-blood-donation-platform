import { createAuthClient } from "better-auth/react"
import { inferAdditionalFields } from "better-auth/client/plugins"
import type { auth } from "@/lib/auth"

export const authClient = createAuthClient({
    /** The base URL of the server (optional if you're using the same domain) */
    // Same-origin by default (auth routes are mounted in this app at /api/auth);
    // set NEXT_PUBLIC_BETTER_AUTH_URL only if the auth server lives elsewhere.
    baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL || process.env.BETTER_AUTH_URL || undefined,
    plugins: [
        // Types the extra sign-up fields (bloodGroup, district, upazila, termsAccepted)
        // from the server config in `@/lib/auth` (type-only import, no server code shipped).
        inferAdditionalFields<typeof auth>(),
    ],
})

export const { signIn, signUp, useSession } = authClient
