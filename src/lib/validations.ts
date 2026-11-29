/**
 * Zod schemas for every client-supplied payload (checkout, auth,
 * newsletter, admin product/coupon/category forms). Route handlers
 * validate ALL input with these — never trust client prices, stock
 * counts or totals; those are always re-derived from the database.
 */
import { z } from "zod";

/** Bangladeshi mobile number: 01XXXXXXXXX or +8801XXXXXXXXX. */
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(\+?880|0)1[3-9]\d{8}$/, "Enter a valid Bangladeshi mobile number (e.g. 01XXXXXXXXX)");

/* ------------------------------------------------------------------ */
/* Checkout + orders                                                   */
/* ------------------------------------------------------------------ */

export const checkoutSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required").max(100),
    email: z.string().trim().email("Enter a valid email address"),
    phone: phoneSchema,
    district: z.string().trim().min(2, "District is required").max(100),
    area: z.string().trim().min(2, "Area is required").max(100),
    address: z.string().trim().min(5, "Enter your full address").max(500),
    postalCode: z.string().trim().max(10).optional(),
    deliveryZone: z.enum(["inside-dhaka", "outside-dhaka"]),
    paymentMethod: z.enum(["cod", "bkash", "nagad", "card"]),
    /** Required for bKash/Nagad (enforced below); ignored for COD/card. */
    transactionId: z.string().trim().max(50).optional(),
    couponCode: z.string().trim().max(32).optional(),
  })
  .superRefine((v, ctx) => {
    if (
      (v.paymentMethod === "bkash" || v.paymentMethod === "nagad") &&
      !v.transactionId?.trim()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["transactionId"],
        message: "Transaction ID is required for bKash/Nagad payments",
      });
    }
  });

export type CheckoutFormValues = z.infer<typeof checkoutSchema>;

/** One line item as sent by the client. Price is NEVER taken from here —
 *  the server looks the price up in the database and recomputes it from
 *  portion + extras (see src/lib/food-pricing.ts). */
export const orderItemSchema = z.object({
  productId: z.string().min(1),
  /** Portion, e.g. "Regular" | "Large". */
  size: z.string().trim().min(1).max(20),
  spiceLevel: z.enum(["mild", "medium", "hot"]).optional(),
  /** Chosen extra ids — the server resolves them against the food's
   *  own extras list and rejects unknown ids. */
  extras: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
  quantity: z.number().int().min(1).max(99),
});

export type OrderItemInput = z.infer<typeof orderItemSchema>;

/** POST /api/orders body = checkout form + cart items. */
export const createOrderSchema = checkoutSchema.extend({
  items: z.array(orderItemSchema).min(1, "Your cart is empty").max(50),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

/** POST /api/cart/validate body. */
export const cartValidateSchema = z.object({
  items: z.array(orderItemSchema).min(1, "Your cart is empty").max(50),
});

/** POST /api/coupons/validate body. */
export const couponValidateSchema = z.object({
  code: z.string().trim().min(1, "Enter a coupon code").max(32),
  subtotal: z.number().min(0),
});

/* ------------------------------------------------------------------ */
/* Reservations                                                        */
/* ------------------------------------------------------------------ */

/** POST /api/reservations body. Date must be today or later (the
 *  route checks "today or later" against Dhaka time, not just format). */
export const reservationSchema = z.object({
  customerName: z.string().trim().min(2, "Your name is required").max(100),
  phone: phoneSchema,
  email: z.string().trim().email("Enter a valid email address").optional(),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  time: z.enum([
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
  ]),
  guests: z.number().int().min(1, "At least 1 guest").max(20, "For 20+ guests, call the restaurant"),
  specialRequests: z.string().trim().max(500).optional(),
});

export type ReservationInput = z.infer<typeof reservationSchema>;

/** PATCH /api/reservations/[id] + /api/admin/reservations/[id] body. */
export const reservationStatusSchema = z.object({
  status: z.enum(["pending", "confirmed", "rejected", "cancelled"]),
});

export type ReservationStatusInput = z.infer<typeof reservationStatusSchema>;

/* ------------------------------------------------------------------ */
/* Reviews                                                             */
/* ------------------------------------------------------------------ */

/** POST /api/reviews body. Only customers with a delivered order
 *  containing the food may review it (enforced in the route). */
export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1, "Pick a rating").max(5),
  text: z.string().trim().min(4, "Tell us a little more").max(2000),
});

export type ReviewInput = z.infer<typeof reviewSchema>;

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(100),
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(6, "Password must be at least 6 characters").max(128),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

/** PATCH /api/account/profile — at least one field must be present.
 *  An empty phone string clears the stored phone number. */
export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(100).optional(),
    phone: z.union([z.literal(""), phoneSchema]).optional(),
  })
  .refine((v) => v.name !== undefined || v.phone !== undefined, {
    message: "Nothing to update",
  });

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

/* ------------------------------------------------------------------ */
/* Newsletter                                                          */
/* ------------------------------------------------------------------ */

export const newsletterSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

/* ------------------------------------------------------------------ */
/* Admin forms (used by the Admin agent's /api/admin/* routes)         */
/* ------------------------------------------------------------------ */

export const foodExtraSchema = z.object({
  id: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(100),
  price: z.number().min(0),
});

export const productSchema = z.object({
  name: z.string().trim().min(2).max(200),
  /** Auto-generated from the name when omitted. */
  slug: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase letters, numbers and hyphens")
    .optional(),
  description: z.string().trim().min(10).max(5000),
  price: z.number().positive("Price must be greater than 0"),
  compareAtPrice: z.number().positive().optional(),
  category: z.string().trim().min(1).max(100),
  audience: z.enum(["men", "women", "kids", "unisex"]),
  images: z.array(z.string().trim().min(1)).min(1, "At least one image is required").max(10),
  /** Portions, e.g. ["Regular", "Large"]. */
  sizes: z.array(z.string().trim().min(1)).min(1, "At least one portion is required").max(20),
  /** Extra BDT for the Large portion (default 80 when omitted). */
  largePriceDelta: z.number().min(0).optional(),
  spiceLevels: z.array(z.enum(["mild", "medium", "hot"])).max(3).optional(),
  extras: z.array(foodExtraSchema).max(10).optional(),
  /** Minutes from order to ready. */
  prepTimeMinutes: z.number().int().min(1).max(240).optional(),
  stock: z.number().int().min(0),
  sku: z.string().trim().min(1).max(50),
  rating: z.number().min(0).max(5).optional(),
  reviewCount: z.number().int().min(0).optional(),
  isNew: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  isTrending: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  careInstructions: z.string().trim().max(2000).optional(),
  tags: z.array(z.string().trim().min(1)).max(20).optional(),
});

export type ProductInput = z.infer<typeof productSchema>;

export const couponSchema = z
  .object({
    code: z.string().trim().min(2).max(32).transform((s) => s.toUpperCase()),
    type: z.enum(["percent", "fixed"]),
    /** Percent (1–100) or fixed BDT amount. */
    value: z.number().positive(),
    minOrder: z.number().min(0).optional(),
    /** Cap for percent coupons; ignored for fixed coupons. */
    maxDiscount: z.number().positive().optional(),
    /** Optional on purpose (no .default): a Zod default makes the input
     *  type (active?) differ from the output type (active), which breaks
     *  react-hook-form typing for the admin coupon form. Routes should
     *  default a missing value to true when storing the coupon. */
    active: z.boolean().optional(),
    expiresAt: z.string().datetime({ offset: true }).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.type === "percent" && v.value > 100) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "Percent discount cannot exceed 100" });
    }
  });

export type CouponInput = z.infer<typeof couponSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  /** Auto-generated from the name when omitted. */
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase letters, numbers and hyphens")
    .optional(),
  audience: z.enum(["men", "women", "kids", "unisex", "all"]),
  image: z.string().trim().min(1),
  description: z.string().trim().max(500).optional(),
});

export type CategoryInput = z.infer<typeof categorySchema>;

/* ------------------------------------------------------------------ */
/* Shared coupon math (used by /api/coupons/validate and /api/orders)  */
/* ------------------------------------------------------------------ */

/**
 * Discount in BDT for a coupon against a subtotal. Percent discounts
 * round DOWN to the whole taka and respect maxDiscount; fixed discounts
 * never exceed the subtotal. Does NOT check active/expiry/minOrder —
 * callers validate those against the stored coupon first.
 */
export function computeCouponDiscount(
  coupon: { type: "percent" | "fixed"; value: number; maxDiscount?: number },
  subtotal: number,
): number {
  if (coupon.type === "percent") {
    const raw = Math.floor((subtotal * coupon.value) / 100);
    return coupon.maxDiscount !== undefined ? Math.min(raw, coupon.maxDiscount) : raw;
  }
  return Math.min(coupon.value, subtotal);
}
