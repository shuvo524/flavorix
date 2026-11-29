/**
 * Better Auth configuration (MongoDB native driver adapter — no Mongoose).
 * - Email + password auth, plus Google login when GOOGLE_CLIENT_ID and
 *   GOOGLE_CLIENT_SECRET are set (see .env.example).
 * - `role` on the user record: "customer" (default) or "admin". Admin
 *   routes check this server-side; never trust the client.
 * - Sessions last 7 days.
 */
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { getRawDb } from "./db";

const googleConfigured = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
);

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  database: mongodbAdapter(getRawDb(), { usePlural: true }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    // Email verification is off until an email provider is configured;
    // accounts work immediately. See README "What still needs Shuvo".
    requireEmailVerification: false,
  },
  socialProviders: googleConfigured
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID as string,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        },
      }
    : {},
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "customer",
        input: false,
      },
      phone: {
        type: "string",
        required: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
  },
  trustedOrigins: [process.env.BETTER_AUTH_URL || "http://localhost:3000"],
});

export type Session = typeof auth.$Infer.Session;
export type AuthUser = typeof auth.$Infer.Session.user;
