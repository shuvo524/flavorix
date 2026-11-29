/**
 * Cart + wishlist state (Zustand, persisted to localStorage for guests).
 * Prices are display-only here — checkout re-validates price and stock
 * server-side via POST /api/cart/validate before an order is placed.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem } from "./types";

interface CartState {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (productId: string, size: string, color: string) => void;
  updateQuantity: (productId: string, size: string, color: string, quantity: number) => void;
  clear: () => void;
  count: () => number;
  subtotal: () => number;
}

const keyOf = (i: Pick<CartItem, "productId" | "size" | "color">) =>
  `${i.productId}::${i.size}::${i.color}`;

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
      removeItem: (productId, size, color) =>
        set((s) => ({
          items: s.items.filter((i) => keyOf(i) !== `${productId}::${size}::${color}`),
        })),
      updateQuantity: (productId, size, color, quantity) =>
        set((s) => ({
          items:
            quantity <= 0
              ? s.items.filter((i) => keyOf(i) !== `${productId}::${size}::${color}`)
              : s.items.map((i) =>
                  keyOf(i) === `${productId}::${size}::${color}` ? { ...i, quantity } : i,
                ),
        })),
      clear: () => set({ items: [] }),
      count: () => get().items.reduce((n, i) => n + i.quantity, 0),
      subtotal: () => get().items.reduce((n, i) => n + i.price * i.quantity, 0),
    }),
    { name: "flavorix-cart" },
  ),
);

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
