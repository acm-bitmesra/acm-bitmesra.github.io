import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import { env } from "@/config/env";
import * as schema from "@/db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),

  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,

  onAPIError: {
    errorURL: "/admin/unauthorized",
  },

  // Explicitly trust only canonical application origins
  trustedOrigins: [
    "http://localhost:3000",
    "https://acmbitm.campsy.app",
  ],

  user: {
    /**
     * Validate User Info on OAuth sign-in:
     * Requires a valid email address from OAuth provider.
     * Open to all students, chapter members, and community participants.
     */
    validateUserInfo: async ({ user, source }) => {
      if (source.oauth?.providerId !== "google") {
        return;
      }

      const email = user.email?.trim().toLowerCase();

      if (!email) {
        return {
          error: "email_not_allowed",
          errorDescription:
            "A valid email address is required to access ACM BIT Mesra services.",
        };
      }

      // Email restriction removed: All verified Google accounts are eligible to participate
      return;
    },
  },

  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      prompt: "select_account",
      enabled: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    },
  },
});
