/**
 * Shared helpers for /api/admin/* route handlers. Every admin route must
 * call `requireAdminApi()` first and return its 403 response when it
 * returns one — never serve admin data without it.
 */
import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/require-admin";

/** Returns a 403 JSON response when the caller is not an admin, else null. */
export async function requireAdminApi(): Promise<NextResponse | null> {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Forbidden — admin access required." }, { status: 403 });
  }
  return null;
}

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

/** Read a JSON body; returns null when the body is missing/invalid. */
export async function readJsonBody(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json();
    if (body && typeof body === "object" && !Array.isArray(body)) {
      return body as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

/** Parse a page/pageSize pair from query params (1-based, capped). */
export function paginationParams(searchParams: URLSearchParams, defaultSize = 20, maxSize = 100) {
  const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
  const pageSize = Math.min(
    maxSize,
    Math.max(1, Number(searchParams.get("pageSize") ?? defaultSize) || defaultSize),
  );
  return { page, pageSize };
}
