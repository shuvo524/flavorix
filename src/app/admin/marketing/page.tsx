import type { Metadata } from "next";
import { getCollection, COLLECTIONS } from "@/lib/db";
import { toISO } from "../_lib/serialize";
import { BannerManager } from "../_components/banner-manager";
import { CouponManager } from "../_components/coupon-manager";

export const metadata: Metadata = { title: "Marketing" };

type RawDoc = Record<string, unknown>;

export default async function AdminMarketingPage() {
  const col = await getCollection(COLLECTIONS.subscribers);
  const [subscriberCount, latestDocs] = await Promise.all([
    col.countDocuments({}),
    col.find({}).sort({ createdAt: -1 }).limit(10).toArray(),
  ]);
  const latest = (latestDocs as unknown as RawDoc[]).map((d) => ({
    email: typeof d.email === "string" ? d.email : "",
    createdAt: toISO(d.createdAt),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Marketing</h1>
        <p className="mt-1 text-sm text-muted">Coupons, homepage banners and your newsletter list.</p>
      </div>

      <CouponManager />
      <BannerManager />

      <section className="rounded-lg border border-line bg-card p-4 sm:p-6">
        <h2 className="text-base font-semibold">Newsletter subscribers</h2>
        <p className="mt-1 text-sm text-muted">
          {subscriberCount} subscriber{subscriberCount === 1 ? "" : "s"} — read-only here. Export
          and email campaigns are not built yet.
        </p>
        {latest.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">No subscribers yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line text-sm">
            {latest.map((s) => (
              <li key={s.email} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="break-all">{s.email}</span>
                <span className="text-xs text-muted">
                  {new Date(s.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
