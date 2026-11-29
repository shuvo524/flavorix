"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import type { Review } from "@/lib/types";
import { RatingStars } from "@/components/store/rating-stars";
import { Button } from "@/components/ui/button";

interface ReviewsResponse {
  reviews: Review[];
  total: number;
  page: number;
  totalPages: number;
}

export function ReviewsTable() {
  const [data, setData] = useState<ReviewsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/reviews?page=${page}`);
      const body = (await res.json()) as ReviewsResponse & { error?: string };
      if (!res.ok) throw new Error(body.error ?? "Failed to load reviews.");
      setData(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load reviews.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (id: string) => {
    setDeleting(id);
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, { method: "DELETE" });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(body.error ?? "Could not delete the review.");
      toast.success("Review deleted.");
      setData((d) =>
        d ? { ...d, reviews: d.reviews.filter((r) => r.id !== id), total: d.total - 1 } : d,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete the review.");
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return <p className="py-6 text-center text-sm text-muted">Loading reviews…</p>;
  }
  if (error) {
    return <p className="py-6 text-center text-sm text-error">{error}</p>;
  }
  if (!data || data.reviews.length === 0) {
    return <p className="py-6 text-center text-sm text-muted">No reviews yet.</p>;
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {data.reviews.map((r) => (
          <li key={r.id} className="rounded-lg border border-line bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <RatingStars rating={r.rating} />
                <span className="text-sm font-medium text-ink">{r.customerName}</span>
                {r.verifiedPurchase && (
                  <span className="text-xs font-medium text-success">Verified purchase</span>
                )}
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={deleting === r.id}
                onClick={() => void remove(r.id)}
                aria-label={`Delete review by ${r.customerName}`}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink/80">{r.text}</p>
            <p className="mt-1 text-xs text-muted">
              {new Date(r.createdAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </p>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between text-sm text-muted">
        <span>
          Page {data.page} of {data.totalPages} ({data.total} reviews)
        </span>
        <span className="flex gap-2">
          <Button variant="outline" size="sm" disabled={data.page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={data.page >= data.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </span>
      </div>
    </div>
  );
}
