"use client";

import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-2xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <TriangleAlert className="h-14 w-14 text-error" aria-hidden />
      <h1 className="mt-5 font-display text-2xl font-bold text-ink sm:text-3xl">Something went wrong</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted sm:text-base">
        We hit a snag loading this page. Please try again — if the problem keeps happening, contact us and
        mention error code {error.digest ?? "unknown"}.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={() => reset()}>
          Try Again
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    </div>
  );
}
