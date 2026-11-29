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

export interface ProductVariant {
  size: string;
  color: string;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  /** Price in BDT. */
  price: number;
  /** Original price when discounted; undefined when no discount. */
  compareAtPrice?: number;
  /** Category slug, e.g. "hoodies", "jackets". */
  category: string;
  audience: Audience;
  images: string[];
  sizes: string[];
  colors: string[];
  /** Stock per size×color is tracked in `variants` when present;
   *  `stock` is the total fallback. */
  stock: number;
  variants?: ProductVariant[];
  sku: string;
  rating: number;
  reviewCount: number;
  isNew?: boolean;
  isBestSeller?: boolean;
  isTrending?: boolean;
  isFeatured?: boolean;
  fabric?: string;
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
  price: number;
  size: string;
  color: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  size: string;
  color: string;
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
  customerName: string;
  rating: number;
  text: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

/** Shape returned by GET /api/products (and collection pages). */
export interface ProductListResponse {
  products: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
