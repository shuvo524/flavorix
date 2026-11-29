/**
 * Admin-side Zod schemas (forms + /api/admin/* routes).
 *
 * These intentionally differ slightly from src/lib/validations.ts
 * (the store/API-side schemas): the admin forms need `.default()`
 * values for checkboxes (isNew, active, ...) and a required slug,
 * while the API-side productSchema allows an omitted slug and
 * optional flags. Keep the two files' shared fields (names, limits,
 * messages) in sync when either changes.
 */
import { z } from "zod";

export const audienceSchema = z.enum(["men", "women", "kids", "unisex"]);
export const categoryAudienceSchema = z.enum(["men", "women", "kids", "unisex", "all"]);

export const productSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  slug: z
    .string()
    .trim()
    .min(2, "Slug must be at least 2 characters")
    .max(140)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase letters, numbers and hyphens"),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(5000),
  price: z.number().positive("Price must be greater than 0"),
  compareAtPrice: z.number().positive("Compare-at price must be greater than 0").optional(),
  category: z.string().trim().min(1, "Category is required"),
  audience: audienceSchema,
  images: z.array(z.string().trim().min(1)).min(1, "At least one image is required"),
  sizes: z.array(z.string().trim().min(1)).min(1, "At least one portion is required"),
  largePriceDelta: z.number().min(0).optional(),
  spiceLevels: z.array(z.enum(["mild", "medium", "hot"])).max(3).optional(),
  extras: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(100),
        price: z.number().min(0),
      }),
    )
    .max(10)
    .optional(),
  prepTimeMinutes: z.number().int().min(1).max(240).optional(),
  stock: z.number().int("Stock must be a whole number").min(0, "Stock cannot be negative"),
  sku: z.string().trim().min(1, "SKU is required").max(60),
  careInstructions: z.string().trim().max(1000).optional(),
  tags: z.array(z.string().trim().min(1)).default([]),
  isNew: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
});

export type ProductFormValues = z.infer<typeof productSchema>;
/** Form input type (before defaults apply) — use as the react-hook-form
 *  TFieldValues generic with zodResolver (zod v4). */
export type ProductFormInput = z.input<typeof productSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  slug: z
    .string()
    .trim()
    .min(2, "Slug must be at least 2 characters")
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase letters, numbers and hyphens"),
  audience: categoryAudienceSchema,
  image: z.string().trim().min(1, "An image is required"),
  description: z.string().trim().max(500).optional(),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;

export const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Code must be at least 3 characters")
    .max(30)
    .regex(/^[A-Za-z0-9_-]+$/, "Code may only contain letters, numbers, - and _"),
  type: z.enum(["percent", "fixed"]),
  value: z.number().positive("Value must be greater than 0"),
  minOrder: z.number().min(0).optional(),
  maxDiscount: z.number().positive().optional(),
  expiresAt: z.string().trim().optional(),
  active: z.boolean().default(true),
});

export type CouponFormValues = z.infer<typeof couponSchema>;
export type CouponFormInput = z.input<typeof couponSchema>;

export const bannerSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(120),
  subtitle: z.string().trim().max(300).optional(),
  image: z.string().trim().min(1, "An image is required"),
  ctaLabel: z.string().trim().max(40).optional(),
  ctaHref: z.string().trim().max(300).optional(),
  position: z.enum(["hero", "promo", "featured"]),
  active: z.boolean().default(true),
});

export type BannerFormValues = z.infer<typeof bannerSchema>;
export type BannerFormInput = z.input<typeof bannerSchema>;

export const orderStatusUpdateSchema = z.object({
  status: z.enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]),
  note: z.string().trim().max(500).optional(),
});

export type OrderStatusUpdateValues = z.infer<typeof orderStatusUpdateSchema>;
