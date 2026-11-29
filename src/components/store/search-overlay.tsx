"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, Search, TrendingUp, X } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/label-badge";

const RECENT_KEY = "flavorix-recent-searches";
const POPULAR_SEARCHES = ["Burger", "Pizza", "Biriyani", "Pasta", "Brownie", "Coffee"];

interface SearchResponse {
  products?: Product[];
}

function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function saveRecent(query: string) {
  try {
    const next = [query, ...loadRecent().filter((q) => q.toLowerCase() !== query.toLowerCase())].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // localStorage unavailable — recent searches are a nice-to-have.
  }
}

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

/** Full-width search overlay: debounced autocomplete, popular + recent searches. */
export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset the overlay each time it opens — the sanctioned "adjust state
  // during render" pattern for resetting state when a prop changes.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setRecent(loadRecent());
      setQuery("");
      setResults([]);
      setFailed(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    // Focus after the panel mounts.
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [open ]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const runSearch = useCallback((q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = q.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      setFailed(false);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (!res.ok) throw new Error("Search failed");
        const data = (await res.json()) as SearchResponse;
        setResults(Array.isArray(data.products) ? data.products : []);
        setFailed(false);
      } catch {
        setResults([]);
        setFailed(true);
      } finally {
        setLoading(false);
      }
    }, 300);
  }, []);

  const submit = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    saveRecent(trimmed);
    onClose();
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/50"
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-0 top-0 z-50 max-h-[85vh] overflow-y-auto bg-card shadow-lift"
            role="dialog"
            aria-modal="true"
            aria-label="Search products"
          >
            <div className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6">
              <div className="flex items-center gap-2">
                <form
                  className="flex min-w-0 flex-1 items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit(query);
                  }}
                >
                  <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden />
                  <Input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      runSearch(e.target.value);
                    }}
                    placeholder="Search burgers, pizza, biriyani…"
                    aria-label="Search products"
                    className="h-11 border-0 text-base shadow-none focus-visible:outline-0"
                  />
                </form>
                <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Close search">
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="mt-4 border-t border-line pt-4">
                {loading ? (
                  <div className="space-y-3" aria-label="Loading suggestions">
                    {Array.from({ length: 3 }, (_, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <Skeleton className="h-12 w-12 shrink-0" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-2/3" />
                          <Skeleton className="h-3 w-1/3" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : query.trim().length >= 2 ? (
                  failed ? (
                    <p className="py-6 text-center text-sm text-muted">
                      Search is unavailable right now. Please try again, or browse all products.
                    </p>
                  ) : results.length > 0 ? (
                    <ul className="divide-y divide-line">
                      {results.slice(0, 6).map((p) => (
                        <li key={p.id}>
                          <Link
                            href={`/products/${p.slug}`}
                            onClick={() => {
                              saveRecent(query.trim());
                              onClose();
                            }}
                            className="flex items-center gap-3 py-3"
                          >
                            <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-paper">
                              {p.images[0] && (
                                <Image src={p.images[0]} alt="" fill sizes="48px" className="object-cover" />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium text-ink">{p.name}</span>
                              <span className="block text-xs text-muted">{formatPrice(p.price)}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="py-6 text-center text-sm text-muted">
                      No products found for &ldquo;{query.trim()}&rdquo;. Try another search.
                    </p>
                  )
                ) : (
                  <div className="space-y-5">
                    {recent.length > 0 && (
                      <div>
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                          <Clock className="h-3.5 w-3.5" /> Recent searches
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {recent.map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => submit(q)}
                              className="rounded-full border border-line bg-paper px-3 py-1.5 text-sm text-ink transition hover:border-accent"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                        <TrendingUp className="h-3.5 w-3.5" /> Popular searches
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {POPULAR_SEARCHES.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => submit(q)}
                            className="rounded-full border border-line bg-paper px-3 py-1.5 text-sm text-ink transition hover:border-accent"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {query.trim().length >= 2 && !failed && (
                  <div className="mt-4 border-t border-line pt-4 text-center">
                    <Button type="button" variant="outline" onClick={() => submit(query)}>
                      View all results for &ldquo;{query.trim()}&rdquo;
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
