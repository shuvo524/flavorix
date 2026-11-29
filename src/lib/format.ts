import { brand } from "@/config/brand";

/** Format a BDT amount, e.g. 1250 -> "৳1,250". */
export function formatPrice(amount: number): string {
  return `${brand.currency.symbol}${amount.toLocaleString("en-US")}`;
}

/** Discount percentage from price vs compare-at price. */
export function discountPercent(price: number, compareAt?: number): number | null {
  if (!compareAt || compareAt <= price) return null;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

/** "neymar-brazil-hoodie" -> URL-safe slug. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
