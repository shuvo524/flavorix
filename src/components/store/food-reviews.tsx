"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { BadgeCheck, Star } from "lucide-react";
import type { Product, Review } from "@/lib/types";
import { useSession } from "@/lib/auth-client";
import { RatingStars } from "@/components/store/rating-stars";
import { Button } from "@/components/ui/button";

/**
 * Reviews for one food: public list + a write form that only appears
 * for signed-in customers who received this food in a delivered order
 * (checked via GET /api/reviews/eligible). One review per customer.
 */
export function FoodReviews({ product }: { product: Product }) {
  const { data: session } = useSession();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [eligible, setEligible] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/reviews?productId=${product.id}`);
        const data = (await res.json()) as { reviews?: Review[] };
        if (!cancelled) setReviews(data.reviews ?? []);
      } catch {
        if (!cancelled) setReviews([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [product.id]);

  useEffect(() => {
    if (!session?.user) {
      setEligible(false);
      setHasReviewed(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/reviews/eligible?productId=${product.id}`);
        const data = (await res.json()) as { eligible?: boolean; hasReviewed?: boolean };
        if (!cancelled) {
          setEligible(Boolean(data.eligible));
          setHasReviewed(Boolean(data.hasReviewed));
        }
      } catch {
        // Review form stays hidden on error.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session, product.id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, rating, text }),
      });
      const data = (await res.json()) as { error?: string; review?: Review };
      if (!res.ok) {
        toast.error(data.error ?? "Could not save your review.");
        return;
      }
      if (data.review) setReviews((r) => [data.review as Review, ...r]);
      setText("");
      setHasReviewed(true);
      setEligible(false);
      toast.success("Thanks for your review!");
    } catch {
      toast.error("Could not save your review. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="reviews-heading" className="mt-14">
      <h2 id="reviews-heading" className="font-display text-xl font-bold text-ink sm:text-2xl">
        Reviews
        {reviews.length > 0 && (
          <span className="ml-2 text-base font-normal text-muted">({reviews.length})</span>
        )}
      </h2>

      {loading ? (
        <p className="mt-4 text-sm text-muted">Loading reviews…</p>
      ) : reviews.length === 0 ? (
        <p className="mt-4 text-sm text-muted">
          No reviews yet — be the first to taste it and tell us what you think.
        </p>
      ) : (
        <ul className="mt-5 space-y-4">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-lg border border-line bg-card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <RatingStars rating={r.rating} />
                <span className="text-sm font-medium text-ink">{r.customerName}</span>
                {r.verifiedPurchase && (
                  <span className="flex items-center gap-1 text-xs font-medium text-success">
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
                    Verified purchase
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink/80">{r.text}</p>
            </li>
          ))}
        </ul>
      )}

      {session?.user ? (
        eligible ? (
          <form onSubmit={submit} className="mt-6 rounded-lg border border-line bg-card p-4">
            <h3 className="text-sm font-semibold text-ink">Write a review</h3>
            <div className="mt-3 flex items-center gap-1" role="radiogroup" aria-label="Your rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  onClick={() => setRating(n)}
                  className="p-0.5"
                >
                  <Star
                    className={
                      n <= rating ? "h-6 w-6 fill-accent text-accent" : "h-6 w-6 text-muted"
                    }
                  />
                </button>
              ))}
            </div>
            <label htmlFor="review-text" className="mt-3 block text-sm font-medium text-ink">
              Your review
            </label>
            <textarea
              id="review-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
              minLength={4}
              maxLength={2000}
              rows={3}
              placeholder="How was the food?"
              className="mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
            <Button type="submit" className="mt-3" disabled={submitting || text.trim().length < 4}>
              {submitting ? "Saving…" : "Submit review"}
            </Button>
          </form>
        ) : hasReviewed ? (
          <p className="mt-6 text-sm text-muted">You have already reviewed this food. Thanks!</p>
        ) : (
          <p className="mt-6 text-sm text-muted">
            Only customers who ordered and received this food can review it.
          </p>
        )
      ) : (
        <p className="mt-6 text-sm text-muted">
          <Link href="/login" className="font-medium text-accent hover:underline">
            Sign in
          </Link>{" "}
          to review this food after your order is delivered.
        </p>
      )}
    </section>
  );
}
