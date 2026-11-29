/**
 * Cart + wishlist state (Zustand, persisted to localStorage for guests).
 * Prices are display-only here — checkout re-validates price and stock
 * server-side via POST /api/cart/validate before an order is placed.
 * Cart lines are keyed by food + portion + spice level + extras, so
 * the same food with different customisations stays on separate lines.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem } from "./types";
import { cartLineKey } from "./food-pricing";

interface CartState {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (productId: string, portion: string, spiceLevel?: string, extrasKey?: string) => void;
  updateQuantity: (productId: string, portion: string, spiceLevel?: string, extrasKey?: string, quantity?: number) => void;
  clear: () => void;
  count: () => number;
  subtotal: () => number;
}

const keyOf = (i: CartItem) =>
  cartLineKey(i.productId, i.size, i.spiceLevel, i.extras);

/** Rebuild a cart line's key from the parts callers pass around. */
const keyFromParts = (
  productId: string,
  portion: string,
  spiceLevel?: string,
  extrasKey?: string,
) => `${productId}::${portion}::${spiceLevel ?? ""}::${extrasKey ?? ""}`;

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) =>
        set((s) => {
          const existing = s.items.find((i) => keyOf(i) === keyOf(item));
          if (existing) {
            return {
              items: s.items.map((i) =>
                keyOf(i) === keyOf(item) ? { ...i, quantity: i.quantity + item.quantity } : i,
              ),
            };
          }
          return { items: [...s.items, item] };
        }),
      removeItem: (productId, portion, spiceLevel, extrasKey) =>
        set((s) => ({
          items: s.items.filter(
            (i) => keyOf(i) !== keyFromParts(productId, portion, spiceLevel, extrasKey),
          ),
        })),
      updateQuantity: (productId, portion, spiceLevel, extrasKey, quantity = 0) =>
        set((s) => ({
          items:
            quantity <= 0
              ? s.items.filter(
                  (i) => keyOf(i) !== keyFromParts(productId, portion, spiceLevel, extrasKey),
                )
              : s.items.map((i) =>
                  keyOf(i) === keyFromParts(productId, portion, spiceLevel, extrasKey)
                    ? { ...i, quantity }
                    : i,
                ),
        })),
      clear: () => set({ items: [] }),
      count: () => get().items.reduce((n, i) => n + i.quantity, 0),
      subtotal: () => get().items.reduce((n, i) => n + i.price * i.quantity, 0),
    }),
    { name: "flavorix-cart" },
  ),
);

/** Extras part of a cart line key, for callers holding a CartItem. */
export function extrasKeyOf(item: CartItem): string {
  return (item.extras ?? []).map((e) => e.id).sort().join(",");
}

interface WishlistState {
  ids: string[];
  toggle: (productId: string) => void;
  has: (productId: string) => boolean;
  clear: () => void;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (productId) =>
        set((s) => ({
          ids: s.ids.includes(productId)
            ? s.ids.filter((id) => id !== productId)
            : [...s.ids, productId],
        })),
      has: (productId) => get().ids.includes(productId),
      clear: () => set({ ids: [] }),
    }),
    { name: "flavorix-wishlist" },
  ),
);
