import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your account to view orders and check out faster.",
};

/**
 * /login — server wrapper reads ?redirect= (Next 16: searchParams is a
 * Promise) and hands it to the client form. After a successful sign-in
 * the user lands on `redirect` (if it is a safe same-site path) or
 * /account.
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect } = await searchParams;
  const safeRedirect =
    redirect && redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : undefined;
  return <LoginForm redirect={safeRedirect} />;
}
