/**
 * FLAVORIX seed data — 24 foods across 12 categories.
 * Prices in BDT, from ~/workspace/flavorix/seed-data-draft.md.
 *
 * IMAGES ARE PLACEHOLDERS in Phase 1: every food points at a local
 * `/foods/<slug>.jpg` path that does not exist yet. Phase 2 collects
 * real royalty-free food photos (Unsplash / Pexels), uploads them to
 * Cloudinary folder `flavorix/foods`, and the seed script rewrites
 * these paths to CDN URLs (see toCdnUrl in scripts/seed-lib.ts).
 * Do NOT seed Atlas with these placeholder paths as if they were
 * real photos.
 *
 * Food fields reuse the shared Product type for Phase 1 (no API
 * breakage): sizes = portion ["Regular", "Large"], colors =
 * ["Standard"], audience = "unisex". Phase 2 remodels Product into
 * a proper Food type (spice level, extras, prep time).
 */
import type { Audience, Product } from "./types";

type SeedProduct = Omit<Product, "id" | "createdAt" | "updatedAt">;

/* Seed data keeps LOCAL /foods/ paths on purpose. This module is
 * evaluated at import time — before any .env.local loading in the seed
 * scripts — so an env-dependent helper here would never see
 * CLOUDINARY_CLOUD_NAME. The CDN rewrite happens in runSeed
 * (scripts/seed-lib.ts), after the env is loaded. */
const IMG = (file: string) => `/foods/${file}`;
const PORTIONS = ["Regular", "Large"];
const STANDARD = ["Standard"];
const SERVE = "Best enjoyed fresh and hot. Consume soon after delivery.";

const p = (
  slug: string,
  name: string,
  price: number,
  compareAtPrice: number | undefined,
  category: string,
  audience: Audience,
  images: string[],
  stock: number,
  rating: number,
  reviewCount: number,
  flags: Partial<Pick<Product, "isNew" | "isBestSeller" | "isTrending" | "isFeatured">>,
  description: string,
): SeedProduct => ({
  slug,
  name,
  description,
  price,
  compareAtPrice,
  category,
  audience,
  images,
  sizes: PORTIONS,
  colors: STANDARD,
  stock,
  sku: `FL-${slug.slice(0, 14).toUpperCase().replace(/[^A-Z0-9]/g, "")}`,
  rating,
  reviewCount,
  tags: [audience, category],
  careInstructions: SERVE,
  ...flags,
});

export const seedProducts: SeedProduct[] = [
  // ---- Burgers ----
  p("classic-burger", "Classic Burger", 349, undefined, "burgers", "unisex",
    [IMG("classic-burger.jpg")], 50, 4.8, 32, { isBestSeller: true, isFeatured: true },
    "Flame-grilled beef patty, melted cheddar, fresh lettuce and tomato in a toasted sesame bun. Our signature burger."),
  p("chicken-cheese-burger", "Chicken Cheese Burger", 299, undefined, "burgers", "unisex",
    [IMG("chicken-cheese-burger.jpg")], 50, 4.7, 21, { isNew: true },
    "Crispy fried chicken fillet with melted cheese and creamy mayo in a soft bun."),

  // ---- Pizza ----
  p("cheese-pizza", "Cheese Pizza", 499, undefined, "pizza", "unisex",
    [IMG("cheese-pizza.jpg")], 40, 4.9, 45, { isBestSeller: true, isFeatured: true },
    "Wood-fired pizza loaded with mozzarella, rich tomato sauce and fresh basil."),
  p("chicken-bbq-pizza", "Chicken BBQ Pizza", 599, 699, "pizza", "unisex",
    [IMG("chicken-bbq-pizza.jpg")], 40, 4.7, 19, {},
    "Smoky BBQ chicken, red onion and capsicum over a cheesy, wood-fired base."),

  // ---- Pasta ----
  p("creamy-alfredo-pasta", "Creamy Alfredo Pasta", 399, undefined, "pasta", "unisex",
    [IMG("creamy-alfredo-pasta.jpg")], 35, 4.8, 24, { isBestSeller: true },
    "Silky white-sauce pasta with grilled chicken and parmesan. Rich, creamy, comforting."),
  p("spicy-arrabbiata-pasta", "Spicy Arrabbiata Pasta", 349, undefined, "pasta", "unisex",
    [IMG("spicy-arrabbiata-pasta.jpg")], 35, 4.6, 14, {},
    "Tomato, garlic and chili pasta with a proper kick. For spice lovers only."),

  // ---- Chicken ----
  p("crispy-fried-chicken", "Crispy Fried Chicken (2 pc)", 249, undefined, "chicken", "unisex",
    [IMG("crispy-fried-chicken.jpg")], 60, 4.7, 28, { isBestSeller: true },
    "Golden, crunchy fried chicken — two pieces served hot with fries."),
  p("grilled-chicken-steak", "Grilled Chicken Steak", 499, undefined, "chicken", "unisex",
    [IMG("grilled-chicken-steak.jpg")], 30, 4.6, 12, {},
    "Char-grilled chicken steak with mushroom sauce and sautéed vegetables."),

  // ---- Biriyani ----
  p("chicken-biriyani", "Chicken Biriyani", 279, undefined, "biriyani", "unisex",
    [IMG("chicken-biriyani.jpg")], 60, 4.8, 52, { isBestSeller: true, isTrending: true },
    "Fragrant basmati biriyani with tender chicken, boiled egg and fresh salad."),
  p("beef-biriyani", "Beef Biriyani", 349, undefined, "biriyani", "unisex",
    [IMG("beef-biriyani.jpg")], 50, 4.7, 26, {},
    "Slow-cooked beef biriyani with aromatic basmati rice, egg and salad."),

  // ---- Thai Food ----
  p("thai-green-curry", "Thai Green Curry", 449, undefined, "thai-food", "unisex",
    [IMG("thai-green-curry.jpg")], 30, 4.7, 15, {},
    "Creamy coconut-milk green curry with chicken and Thai basil. Served with rice."),
  p("pad-thai-noodles", "Pad Thai Noodles", 399, undefined, "thai-food", "unisex",
    [IMG("pad-thai-noodles.jpg")], 30, 4.6, 11, {},
    "Stir-fried rice noodles with egg, crushed peanut and a tangy-sweet sauce."),

  // ---- Chinese Food ----
  p("chicken-fried-rice", "Chicken Fried Rice", 299, undefined, "chinese-food", "unisex",
    [IMG("chicken-fried-rice.jpg")], 50, 4.6, 18, {},
    "Wok-tossed fried rice with chicken, egg and fresh vegetables."),
  p("hakka-noodles", "Hakka Noodles", 329, undefined, "chinese-food", "unisex",
    [IMG("hakka-noodles.jpg")], 50, 4.5, 9, {},
    "Soft Hakka noodles stir-fried with chicken, vegetables and soy sauce."),

  // ---- Fast Food ----
  p("french-fries-large", "French Fries (Large)", 149, undefined, "fast-food", "unisex",
    [IMG("french-fries-large.jpg")], 80, 4.6, 22, {},
    "Crispy golden fries, served hot. Add cheese sauce for extra indulgence."),
  p("chicken-nuggets", "Chicken Nuggets (8 pc)", 199, undefined, "fast-food", "unisex",
    [IMG("chicken-nuggets.jpg")], 80, 4.6, 17, {},
    "Eight crispy chicken nuggets with your choice of dip."),

  // ---- Snacks ----
  p("chicken-sandwich", "Chicken Sandwich", 199, undefined, "snacks", "unisex",
    [IMG("chicken-sandwich.jpg")], 50, 4.5, 13, {},
    "Grilled chicken sandwich with fresh salad and mayo on toasted bread."),
  p("garlic-bread", "Garlic Bread", 149, undefined, "snacks", "unisex",
    [IMG("garlic-bread.jpg")], 50, 4.5, 10, {},
    "Buttery garlic bread with a melted cheese topping."),

  // ---- Coffee ----
  p("cappuccino", "Cappuccino", 179, undefined, "coffee", "unisex",
    [IMG("cappuccino.jpg")], 60, 4.7, 16, {},
    "Rich espresso topped with velvety steamed milk foam."),
  p("cold-coffee", "Cold Coffee", 199, undefined, "coffee", "unisex",
    [IMG("cold-coffee.jpg")], 60, 4.6, 14, { isTrending: true },
    "Chilled iced coffee with whipped cream — the perfect cooler."),

  // ---- Drinks ----
  p("fresh-orange-juice", "Fresh Orange Juice", 149, undefined, "drinks", "unisex",
    [IMG("fresh-orange-juice.jpg")], 60, 4.7, 12, {},
    "Freshly squeezed orange juice, no added sugar."),
  p("cold-soft-drink", "Cold Soft Drink", 99, undefined, "drinks", "unisex",
    [IMG("cold-soft-drink.jpg")], 100, 4.5, 20, {},
    "Chilled soft drink, served ice-cold with your meal."),

  // ---- Desserts ----
  p("chocolate-brownie", "Chocolate Brownie", 199, undefined, "desserts", "unisex",
    [IMG("chocolate-brownie.jpg")], 40, 4.8, 25, { isBestSeller: true },
    "Warm, fudgy chocolate brownie served with a scoop of vanilla ice cream."),
  p("cheesecake-slice", "Cheesecake Slice", 249, undefined, "desserts", "unisex",
    [IMG("cheesecake-slice.jpg")], 40, 4.7, 15, {},
    "Creamy baked cheesecake with a strawberry topping."),
];

export const seedCategories = [
  { slug: "burgers", name: "Burgers", audience: "all" as const, image: IMG("category-burgers.jpg"), description: "Juicy, flame-grilled burgers." },
  { slug: "pizza", name: "Pizza", audience: "all" as const, image: IMG("category-pizza.jpg"), description: "Wood-fired pizza, hot and cheesy." },
  { slug: "pasta", name: "Pasta", audience: "all" as const, image: IMG("category-pasta.jpg"), description: "Rich and creamy pasta dishes." },
  { slug: "chicken", name: "Chicken", audience: "all" as const, image: IMG("category-chicken.jpg"), description: "Crispy fried and grilled chicken." },
  { slug: "biriyani", name: "Biriyani", audience: "all" as const, image: IMG("category-biriyani.jpg"), description: "Fragrant basmati biriyani." },
  { slug: "thai-food", name: "Thai Food", audience: "all" as const, image: IMG("category-thai-food.jpg"), description: "Thai curries and noodles." },
  { slug: "chinese-food", name: "Chinese Food", audience: "all" as const, image: IMG("category-chinese-food.jpg"), description: "Wok-tossed rice and noodles." },
  { slug: "fast-food", name: "Fast Food", audience: "all" as const, image: IMG("category-fast-food.jpg"), description: "Quick bites — fries, nuggets and more." },
  { slug: "snacks", name: "Snacks", audience: "all" as const, image: IMG("category-snacks.jpg"), description: "Light snacks for any time." },
  { slug: "coffee", name: "Coffee", audience: "all" as const, image: IMG("category-coffee.jpg"), description: "Hot and iced coffee." },
  { slug: "drinks", name: "Drinks", audience: "all" as const, image: IMG("category-drinks.jpg"), description: "Fresh juices and cold drinks." },
  { slug: "desserts", name: "Desserts", audience: "all" as const, image: IMG("category-desserts.jpg"), description: "Sweet endings — brownies, cheesecake." },
];

export const seedReviews = [
  { productSlug: "classic-burger", customerName: "Tanvir H.", rating: 5, text: "The Classic Burger is genuinely juicy and the bun is so fresh. Delivery to Dhaka took under an hour.", verifiedPurchase: true },
  { productSlug: "cheese-pizza", customerName: "Nusrat J.", rating: 5, text: "The Cheese Pizza arrived hot and cheesy, even better than the photo. My favourite order.", verifiedPurchase: true },
  { productSlug: "chicken-biriyani", customerName: "Rahim U.", rating: 4, text: "Proper biriyani — fragrant rice, tender chicken, good portion. Would order again.", verifiedPurchase: true },
  { productSlug: "chocolate-brownie", customerName: "Farhana K.", rating: 5, text: "Warm brownie with ice cream is the perfect ending. My kids loved it.", verifiedPurchase: true },
];

export const seedCoupons = [
  { code: "FLAVOR20", type: "percent" as const, value: 20, minOrder: 200, maxDiscount: 300, active: true },
  { code: "WELCOME10", type: "percent" as const, value: 10, minOrder: 500, maxDiscount: 500, active: true },
];
