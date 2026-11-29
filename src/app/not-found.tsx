import Link from "next/link";
import { SearchX } from "lucide-react";
import { brand } from "@/config/brand";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-2xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <SearchX className="h-14 w-14 text-muted" aria-hidden />
      <p className="mt-5 font-display text-6xl font-bold text-ink">404</p>
      <h1 className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted sm:text-base">
        The page you&apos;re looking for doesn&apos;t exist or has moved. Let&apos;s get you back to shopping
        at {brand.name}.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button size="lg" asChild>
          <Link href="/">Back to Home</Link>
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link href="/products">Browse Products</Link>
        </Button>
      </div>
    </div>
  );
}
