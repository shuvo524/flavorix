import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/auth/config -> { googleEnabled: boolean }
 * The login/register pages are client components and cannot read server
 * env vars, so they fetch this to decide whether to show the Google
 * sign-in button. Google is enabled only when both OAuth env vars are set
 * (same condition as src/lib/auth.ts).
 */
export async function GET() {
  return NextResponse.json({
    googleEnabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  });
}
