"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BadgeCheck, ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { RatingStars } from "@/components/store/rating-stars";
import { Button } from "@/components/ui/button";
import { EASE_OUT } from "@/components/store/motion-kit";
import { cn } from "@/lib/utils";

export interface TestimonialReview {
  id: string;
  text: string;
  rating: number;
  customerName: string;
  verifiedPurchase?: boolean;
  productName?: string;
  productSlug?: string;
}

/** Auto-advancing testimonial carousel (pauses on hover). */
export function TestimonialCarousel({ reviews }: { reviews: TestimonialReview[] }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = reviews.length;

  useEffect(() => {
    if (reduce || paused || count <= 1) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), 5000);
    return () => clearInterval(t);
  }, [paused, count, reduce]);

  if (count === 0) return null;
  const review = reviews[index];

  return (
    <div
      className="relative mx-auto max-w-3xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative min-h-[220px] overflow-hidden rounded-2xl border border-line bg-card p-6 text-center shadow-card sm:p-10">
        <Quote className="mx-auto h-8 w-8 text-accent" aria-hidden />
        <AnimatePresence mode="wait">
          <motion.figure
            key={review.id}
            initial={reduce ? false : { opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? undefined : { opacity: 0, x: -40 }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
          >
            <div className="mt-4 flex justify-center">
              <RatingStars rating={review.rating} />
            </div>
            <blockquote className="mt-4 text-base leading-relaxed text-ink/90 sm:text-lg">
              &ldquo;{review.text}&rdquo;
            </blockquote>
            <figcaption className="mt-5">
              <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-ink">
                {review.customerName}
                {review.verifiedPurchase && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> Verified Purchase
                  </span>
                )}
              </p>
              {review.productName && (
                <p className="mt-1 text-xs text-muted">
                  {review.productSlug ? (
                    <Link href={`/products/${review.productSlug}`} className="hover:underline">
                      {review.productName}
                    </Link>
                  ) : (
                    review.productName
                  )}
                </p>
              )}
            </figcaption>
          </motion.figure>
        </AnimatePresence>
      </div>

      <div className="mt-5 flex items-center justify-center gap-4">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="rounded-full"
          onClick={() => setIndex((i) => (i - 1 + count) % count)}
          aria-label="Previous review"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-1.5">
          {reviews.map((r, i) => (
            <button
              key={r.id}
              type="button"
              aria-label={`Show review ${i + 1}`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
              className={cn(
                "h-2 rounded-full transition-all",
                i === index ? "w-7 bg-accent" : "w-2 bg-line hover:bg-muted",
              )}
            />
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="rounded-full"
          onClick={() => setIndex((i) => (i + 1) % count)}
          aria-label="Next review"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
