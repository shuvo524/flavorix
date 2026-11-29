import { Star, StarHalf } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingStarsProps {
  rating: number;
  className?: string;
  starClassName?: string;
}

/** 5-star rating display with half-star support. Server-safe. */
export function RatingStars({ rating, className, starClassName }: RatingStarsProps) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;

  return (
    <span
      className={cn("inline-flex items-center gap-0.5 text-ink", className)}
      role="img"
      aria-label={`Rated ${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }, (_, i) => {
        if (i < full) {
          return <Star key={i} className={cn("h-3.5 w-3.5 fill-ink", starClassName)} aria-hidden />;
        }
        if (i === full && half) {
          return (
            <span key={i} className="relative inline-flex" aria-hidden>
              <Star className={cn("h-3.5 w-3.5 text-muted", starClassName)} />
              <StarHalf className={cn("absolute inset-0 h-3.5 w-3.5 fill-ink text-ink", starClassName)} />
            </span>
          );
        }
        return <Star key={i} className={cn("h-3.5 w-3.5 text-muted", starClassName)} aria-hidden />;
      })}
    </span>
  );
}
