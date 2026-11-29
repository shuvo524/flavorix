/**
 * Server-side session helpers. Use in Server Components, Route Handlers
 * and Server Actions — never in client components.
 */
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, type AuthUser } from "./auth";

/** Current signed-in user, or null. */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

/** Require a signed-in user; redirects to /login when missing. */
export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Require an admin user; redirects to /login (or / for non-admins). */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if ((user as { role?: string }).role !== "admin") redirect("/");
  return user;
}

/** Admin check for Route Handlers (returns boolean, no redirect). */
export async function isAdminRequest(): Promise<boolean> {
  const user = await getCurrentUser();
  return (user as { role?: string } | null)?.role === "admin";
}
