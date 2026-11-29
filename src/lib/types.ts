/** Shared domain types for Flavorix. MongoDB documents use `_id: ObjectId`
 *  in the database; API responses serialize it to `id: string`. */

export type Audience = "men" | "women" | "kids" | "unisex";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "cod" | "bkash" | "nagad" | "card";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type DeliveryZone = "inside-dhaka" | "outside-dhaka";

/** Spice levels a food can be ordered at. */
export type SpiceLevel = "mild" | "medium" | "hot";

/** One paid add-on for a food, e.g. Extra Cheese +50. */
export interface FoodExtra {
  id: string;
  label: string;
  /** Price in BDT added to the unit price when selected. */
  price: number;
}

/** Portion names. `sizes` on Product is the list of portions. */
export const PORTIONS = ["Regular", "Large"] as const;

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  /** Base price in BDT (Regular portion, no extras). */
  price: number;
  /** Original price when discounted; undefined when no discount. */
  compareAtPrice?: number;
  /** Category slug, e.g. "burgers", "pizza". */
  category: string;
  audience: Audience;
  images: string[];
  /** Portions, e.g. ["Regular", "Large"]. */
  sizes: string[];
  /** Extra BDT added to `price` for the Large portion (default 80). */
  largePriceDelta?: number;
  /** Spice levels the food can be ordered at. Empty = not spicy / N/A. */
  spiceLevels?: SpiceLevel[];
  /** Paid add-ons offered for this food. */
  extras?: FoodExtra[];
  /** Minutes from order to ready. */
  prepTimeMinutes?: number;
  /** Stock per size×color is tracked in `variants` when present;
   *  `stock` is the total fallback. */
  stock: number;
  sku: string;
  rating: number;
  reviewCount: number;
  isNew?: boolean;
  isBestSeller?: boolean;
  isTrending?: boolean;
  isFeatured?: boolean;
  careInstructions?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  audience: Audience | "all";
  image: string;
  description?: string;
  productCount?: number;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  /** Unit price in BDT, already including portion delta + extras. */
  price: number;
  /** Portion, e.g. "Regular" | "Large". */
  size: string;
  spiceLevel?: SpiceLevel;
  extras?: FoodExtra[];
  quantity: number;
}

export interface OrderItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  /** Unit price in BDT at order time (portion + extras included). */
  price: number;
  /** Portion, e.g. "Regular" | "Large". */
  size: string;
  spiceLevel?: SpiceLevel;
  extras?: FoodExtra[];
  quantity: number;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  email: string;
  district: string;
  area: string;
  address: string;
  postalCode?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  items: OrderItem[];
  shipping: ShippingAddress;
  deliveryZone: DeliveryZone;
  deliveryCharge: number;
  subtotal: number;
  discount: number;
  couponCode?: string;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  /** bKash/Nagad transaction id, or SSLCommerz tran_id. */
  transactionId?: string;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; at: string; note?: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrder?: number;
  maxDiscount?: number;
  active: boolean;
  expiresAt?: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  image: string;
  ctaLabel?: string;
  ctaHref?: string;
  position: "hero" | "promo" | "featured";
  active: boolean;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  /** Signed-in user who wrote it (undefined for legacy seed reviews). */
  userId?: string;
  customerName: string;
  rating: number;
  text: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export type ReservationStatus = "pending" | "confirmed" | "rejected" | "cancelled";

/** Table reservation. One date + time-slot holds at most
 *  MAX_RESERVATIONS_PER_SLOT confirmed/pending reservations. */
export interface Reservation {
  id: string;
  userId?: string;
  customerName: string;
  phone: string;
  email?: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  /** Time slot, e.g. "19:00". */
  time: string;
  guests: number;
  specialRequests?: string;
  status: ReservationStatus;
  createdAt: string;
  updatedAt: string;
}

/** Bookable time slots (24h clock). */
export const RESERVATION_TIME_SLOTS = [
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
  "22:00",
] as const;

/** How many reservations one date + time slot accepts. */
export const MAX_RESERVATIONS_PER_SLOT = 8;

/** Largest party size for one reservation. */
export const MAX_RESERVATION_GUESTS = 20;

/** Shape returned by GET /api/products (and collection pages). */
export interface ProductListResponse {
  products: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
