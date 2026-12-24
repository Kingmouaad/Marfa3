import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/prisma/db";
import { prisma8Adapter } from "@/lib/auth/prisma8-adapter";
import service from "../../../service.ts";

/**
 * Under Composer the secret and public URL come from the service node. Outside
 * it (`next dev`, `next build`) they are unavailable and Better Auth falls back
 * to BETTER_AUTH_SECRET / BETTER_AUTH_URL, refusing to run in production
 * without a secret.
 */
function composerAuthConfig() {
  try {
    return {
      secret: service.input().authSecret.expose(),
      baseURL: service.origin(),
    };
  } catch {
    return {};
  }
}

export const auth = betterAuth({
  ...composerAuthConfig(),
  database: prisma8Adapter(db),
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      // Everyone picks reader or author for themselves when they register.
      isAuthor: { type: "boolean", required: false, defaultValue: false },
    },
  },
  databaseHooks: {
    user: {
      update: {
        // The choice is final: refuse updates that try to change it.
        before: async (data) => ("isAuthor" in data ? false : undefined),
      },
    },
  },
  plugins: [nextCookies()],
});
