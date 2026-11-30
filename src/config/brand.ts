/**
 * FLAVORIX — Brand Configuration (WHITE-LABEL)
 * ============================================================
 * This is the SINGLE source of truth for everything brand-specific.
 * To rebrand this restaurant, change ONLY this file
 * (plus the logo image and the food seed data in
 * src/lib/seed-data.ts). No component hardcodes the brand name,
 * logo, contact details, or hero copy — they all read from here.
 *
 * Project email (all service accounts — Vercel, MongoDB Atlas,
 * Cloudinary, SSLCommerz — use this one email):
 *   webdevelopmentlearner27@gmail.com
 */

export const brand = {
  /** Display name — used in header, footer, metadata, emails. */
  name: "Flavorix",
  /** Short name without accents, for slugs / filenames / ids. */
  slug: "flavorix",
  tagline: "Good Food. Good Mood.",

  /** Logo: text wordmarks are used everywhere for now (header,
   *  footer, admin). When a Flavorix logo PNG exists, put it at
   *  /brand/logo.png and set image here. */
  logo: {
    image: "",
    alt: "Flavorix — Good Food. Good Mood.",
  },

  /** Contact details — TODO (owner): replace with the restaurant's
   *  real address, hours and social pages before going live. */
  contact: {
    email: "webdevelopmentlearner27@gmail.com",
    phone: "+880 1782-019073",
    whatsapp: "", // TODO: restaurant WhatsApp number, e.g. "8801XXXXXXXXX"
    address: "Dhaka, Bangladesh", // TODO: real restaurant address
    hours: "Every day, 10:00 AM – 11:00 PM",
  },

  /** Payment numbers shown at checkout for manual bKash/Nagad payments.
   *  Both are the owner's number for now; change Nagad here if it
   *  ever differs from bKash. */
  payments: {
    bkashNumber: "01782-019073",
    nagadNumber: "01782-019073",
  },

  /** Social links. TODO (owner): replace with the restaurant's own pages. */
  social: {
    facebook: "https://www.facebook.com/flavorix",
    instagram: "https://www.instagram.com/flavorix",
    youtube: "https://www.youtube.com/@flavorix",
  },

  /** Announcement bar (top of every page). Set `enabled: false` to hide. */
  announcement: {
    enabled: true,
    text: "GET 20% OFF ON YOUR FIRST ORDER — USE CODE: FLAVOR20",
    dismissible: true,
  },

  /** Homepage hero copy. */
  hero: {
    heading: "Delicious Food Better Together",
    description:
      "Experience the perfect blend of taste, ambiance and hospitality at Flavorix.",
    primaryCta: { label: "Order Now", href: "/products" },
    secondaryCta: { label: "Explore Our Menu", href: "/products" },
    image: "/foods/hero-burger.jpg",
    imageAlt: "Signature Flavorix burger on a wooden board",
  },

  /** Featured dish editorial banner on the homepage. */
  featuredCollection: {
    heading: "CHEF'S SPECIAL",
    description: "Handpicked by our chefs — the dishes our regulars ask for by name.",
    cta: { label: "EXPLORE THE MENU", href: "/products" },
    image: "/foods/classic-burger.jpg",
    imageAlt: "Flavorix Classic Burger",
  },

  /** Promo banner on the homepage. */
  promo: {
    heading: "GET 20% OFF ON YOUR FIRST ORDER",
    description: "Use code FLAVOR20 at checkout. Fresh food, honest prices — delivered hot across Dhaka.",
    cta: { label: "ORDER NOW", href: "/products" },
  },

  /** Delivery charges in BDT (backend is the source of truth at
   *  checkout — these are the display values, kept in sync). */
  delivery: {
    insideDhaka: 60,
    outsideDhaka: 120,
    freeShippingThreshold: 1000,
  },

  /** Currency. */
  currency: {
    code: "BDT",
    symbol: "৳",
  },

  /** SEO defaults. */
  seo: {
    title: "Flavorix — Good Food. Good Mood. | Restaurant & Café in Bangladesh",
    description:
      "Flavorix is a premium restaurant & café in Bangladesh. Order burgers, pizza, pasta, biriyani, Thai and Chinese food — cash on delivery and online payment.",
    siteUrl: "https://flavorix.vercel.app",
  },

  /** Design tokens (mirrored in globals.css @theme). Light theme:
   *  warm cream paper, white cards, dark warm-brown text, and a
   *  yellow gradient (amber-300 → amber-400 → amber-500) for
   *  primary actions and highlights. */
  colors: {
    black: "#241C12",
    surface: "#FFFFFF",
    light: "#FFFDF5",
    white: "#FFFFFF",
    accent: "#F59E0B",
    accentDark: "#D97706",
    gray: "#78716C",
    border: "#EAE2D3",
    success: "#23865A",
    error: "#DC4444",
  },
} as const;

export type Brand = typeof brand;
