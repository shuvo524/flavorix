import type { Metadata } from "next";
import { ReviewsTable } from "../_components/reviews-table";

export const metadata: Metadata = { title: "Reviews" };

export default function AdminReviewsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reviews</h1>
        <p className="mt-1 text-sm text-muted">
          Customer reviews from delivered orders. Deleting one recomputes the food&apos;s rating.
        </p>
      </div>
      <ReviewsTable />
    </div>
  );
}
