/**
 * Food pricing — the ONE place that knows how a food's unit price is
 * built. The food detail page, the cart, the cart-validate route and
 * the order route all use this, so a client can never pay a different
 * price than the server computes.
 *
 * unitPrice = base price
 *   + largePriceDelta when portion is "Large"
 *   + sum of selected extras (each matched by id against the food's
 *     own extras list — an extra the food does not offer is rejected).
 */
import type { FoodExtra, Product, SpiceLevel } from "./types";

/** Default Large-portion surcharge in BDT when a food does not set one. */
export const DEFAULT_LARGE_PRICE_DELTA = 80;

/** Default paid add-ons for savoury foods. */
export const SAVOURY_EXTRAS: FoodExtra[] = [
  { id: "extra-cheese", label: "Extra Cheese", price: 50 },
  { id: "extra-topping", label: "Extra Topping", price: 60 },
];

export function largePriceDelta(product: Product): number {
  return product.largePriceDelta ?? DEFAULT_LARGE_PRICE_DELTA;
}

/** Extra cost of the Large portion over the Regular portion. */
export function portionDelta(product: Product, portion: string): number {
  return portion === "Large" ? largePriceDelta(product) : 0;
}

/**
 * Resolve client-chosen extras against the food's own extras list.
 * Returns the matched extras with the SERVER's prices, or null when
 * any chosen extra id is not offered for this food.
 */
export function resolveExtras(
  product: Product,
  chosenIds: string[] | undefined,
): FoodExtra[] | null {
  if (!chosenIds || chosenIds.length === 0) return [];
  const offered = product.extras ?? [];
  const resolved: FoodExtra[] = [];
  for (const id of chosenIds) {
    const match = offered.find((e) => e.id === id);
    if (!match) return null;
    resolved.push(match);
  }
  return resolved;
}

/** Unit price for one food with a portion + extras. */
export function unitPrice(
  product: Product,
  portion: string,
  extras: FoodExtra[],
): number {
  return (
    product.price +
    portionDelta(product, portion) +
    extras.reduce((n, e) => n + e.price, 0)
  );
}

/** Is this spice level orderable for this food? Foods with no
 *  spiceLevels list (drinks, desserts, coffee) take no spice level. */
export function isSpiceLevelValid(
  product: Product,
  spiceLevel: SpiceLevel | undefined,
): boolean {
  const offered = product.spiceLevels ?? [];
  if (offered.length === 0) return spiceLevel === undefined;
  return spiceLevel !== undefined && offered.includes(spiceLevel);
}

/** Default spice level offered for a food (middle of its list). */
export function defaultSpiceLevel(product: Product): SpiceLevel | undefined {
  const offered = product.spiceLevels ?? [];
  return offered.length > 0 ? (offered[1] ?? offered[0]) : undefined;
}

/**
 * Cart-line identity: same food + same portion + same spice + same
 * extras (order-independent) merges into one line; anything else is
 * a separate line.
 */
export function cartLineKey(
  productId: string,
  portion: string,
  spiceLevel: SpiceLevel | undefined,
  extras: FoodExtra[] | undefined,
): string {
  const extraIds = (extras ?? []).map((e) => e.id).sort().join(",");
  return `${productId}::${portion}::${spiceLevel ?? ""}::${extraIds}`;
}

/** Human-readable summary of a cart line's customisation. */
export function customisationSummary(item: {
  size: string;
  spiceLevel?: SpiceLevel;
  extras?: FoodExtra[];
}): string {
  const parts: string[] = [item.size];
  if (item.spiceLevel) parts.push(`${item.spiceLevel} spice`);
  if (item.extras && item.extras.length > 0) {
    parts.push(item.extras.map((e) => e.label).join(", "));
  }
  return parts.join(" · ");
}
