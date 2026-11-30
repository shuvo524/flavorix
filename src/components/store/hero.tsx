"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Clock, Sparkles, Star } from "lucide-react";
import { brand } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { GoldParticles, Tilt, EASE_OUT } from "@/components/store/motion-kit";

/** Words of the hero headline, staggered in one by one. */
function StaggeredHeadline() {
  const reduce = useReducedMotion();
  const line1 = ["Delicious", "Food"];
  const line2 = ["Better", "Together"];
  const word = (w: string, i: number, line: number) => (
    <motion.span
      key={`${line}-${w}`}
      className="inline-block"
      initial={reduce ? false : { opacity: 0, y: 28, rotate: 2 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 0.6, delay: 0.15 + (line * 2 + i) * 0.09, ease: EASE_OUT }}
    >
      {w}
      {i < 1 ? "\u00A0" : ""}
    </motion.span>
  );
  return (
    <h1 className="font-display text-[2.6rem] font-bold leading-[1.05] text-ink sm:text-6xl lg:text-[4.2rem]">
      <span className="block">{line1.map((w, i) => word(w, i, 0))}</span>
      <span className="gradient-sun-text block italic">{line2.map((w, i) => word(w, i, 1))}</span>
    </h1>
  );
}

function FloatingBadge({
  className,
  delay,
  children,
}: {
  className?: string;
  delay: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`animate-float absolute z-10 flex items-center gap-2 rounded-full border border-line bg-card/90 px-3 py-2 shadow-lift backdrop-blur ${className ?? ""}`}
      style={{ animationDelay: delay }}
    >
      {children}
    </div>
  );
}

/**
 * Sunny split hero (light theme): warm cream panel with soft yellow
 * glows, gradient headline, dish in an arch frame with 3D mouse
 * tilt — the headline NEVER sits on the photo.
 */
export function Hero() {
  const reduce = useReducedMotion();
  return (
    <section aria-label="Featured" className="relative overflow-hidden bg-cream">
      {/* Soft yellow radial glows + particles behind everything. */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background:
            "radial-gradient(60% 50% at 78% 30%, rgba(250,204,21,0.35), transparent 65%), radial-gradient(45% 40% at 12% 85%, rgba(245,158,11,0.20), transparent 60%)",
        }}
      />
      <GoldParticles count={16} />

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:gap-6 lg:py-20">
        {/* Copy */}
        <div className="text-center lg:text-left">
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            className="mx-auto inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-amber-800 lg:mx-0"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            {brand.tagline}
          </motion.p>

          <div className="mt-5">
            <StaggeredHeadline />
          </div>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.55, ease: EASE_OUT }}
            className="mx-auto mt-5 max-w-md text-base leading-relaxed text-muted lg:mx-0"
          >
            {brand.hero.description}
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.68, ease: EASE_OUT }}
            className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start"
          >
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Button size="lg" asChild className="px-6">
                <Link href={brand.hero.primaryCta.href}>
                  {brand.hero.primaryCta.label}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="border-amber-300 bg-white px-6 text-ink shadow-sm hover:border-accent hover:text-amber-900"
              >
                <Link href={brand.hero.secondaryCta.href}>{brand.hero.secondaryCta.label}</Link>
              </Button>
            </motion.div>
          </motion.div>

          {/* Trust stats */}
          <motion.dl
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.85 }}
            className="mt-9 flex items-center justify-center gap-4 sm:gap-6 lg:justify-start"
          >
            <div className="text-center lg:text-left">
              <dt className="sr-only">Average rating</dt>
              <dd className="flex items-center justify-center gap-1 whitespace-nowrap text-lg font-bold text-ink lg:justify-start">
                <Star className="h-4 w-4 fill-accent text-accent" aria-hidden /> 4.8
              </dd>
              <dd className="whitespace-nowrap text-xs text-muted">2,400+ reviews</dd>
            </div>
            <span className="h-9 w-px shrink-0 bg-line" aria-hidden />
            <div className="text-center lg:text-left">
              <dt className="sr-only">Delivery time</dt>
              <dd className="whitespace-nowrap text-lg font-bold text-ink">30–45 min</dd>
              <dd className="whitespace-nowrap text-xs text-muted">Fast delivery</dd>
            </div>
            <span className="h-9 w-px shrink-0 bg-line" aria-hidden />
            <div className="text-center lg:text-left">
              <dt className="sr-only">Categories</dt>
              <dd className="whitespace-nowrap text-lg font-bold text-ink">12+</dd>
              <dd className="whitespace-nowrap text-xs text-muted">Food categories</dd>
            </div>
          </motion.dl>
        </div>

        {/* Dish in an arch frame with 3D tilt + floating badges */}
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.35, ease: EASE_OUT }}
          className="relative mx-auto w-full max-w-md lg:max-w-none"
        >
          {/* Soft yellow glow behind the dish */}
          <div
            className="pointer-events-none absolute -inset-8 rounded-full opacity-70 blur-3xl"
            aria-hidden
            style={{ background: "radial-gradient(closest-side, rgba(250,204,21,0.55), transparent)" }}
          />
          <Tilt max={9} className="relative">
            <div className="arch relative aspect-[4/5] w-full overflow-hidden border-2 border-amber-200 shadow-lift ring-4 ring-amber-100/70">
              <Image
                src={brand.hero.image}
                alt={brand.hero.imageAlt}
                fill
                sizes="(max-width: 1024px) 90vw, 45vw"
                className="object-cover"
                priority
              />
              {/* Bottom scrim only for the caption chip, never for text. */}
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 to-transparent" aria-hidden />
              <p className="absolute inset-x-0 bottom-4 text-center text-sm font-semibold tracking-wide text-white">
                Signature Classic Burger · ৳349
              </p>
            </div>
          </Tilt>

          <FloatingBadge className="-left-2 top-10 sm:-left-4" delay="0.4s">
            <Star className="h-4 w-4 fill-accent text-accent" aria-hidden />
            <span className="text-sm font-bold text-ink">4.8</span>
            <span className="text-xs text-muted">Loved by all</span>
          </FloatingBadge>

          <FloatingBadge className="-right-2 top-1/3 sm:-right-4" delay="1.2s">
            <Clock className="h-4 w-4 text-accent" aria-hidden />
            <span className="text-sm font-semibold text-ink">30–45 min</span>
          </FloatingBadge>

          <FloatingBadge className="bottom-16 left-2 sm:left-6" delay="2s">
            <Sparkles className="h-4 w-4 text-accent" aria-hidden />
            <span className="text-sm font-semibold text-ink">Chef&apos;s Special</span>
          </FloatingBadge>
        </motion.div>
      </div>
    </section>
  );
}
