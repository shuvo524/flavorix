"use client";

import { useMemo, useRef, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Shared motion primitives for the Flavorix premium redesign.
 * Every animation respects prefers-reduced-motion (via
 * framer-motion's useReducedMotion) and disables heavy motion
 * on touch devices where it makes no sense.
 */

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Fade + rise once when scrolled into view. */
export function Reveal({
  children,
  delay = 0,
  y = 24,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, delay, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
}

export const staggerContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

export const staggerItem = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT } },
};

/** Staggered entrance for grids (menu, homepage rows). */
export function Stagger({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      variants={reduce ? undefined : staggerContainer}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-40px" }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      variants={reduce ? undefined : staggerItem}
    >
      {children}
    </motion.div>
  );
}

/**
 * Mouse-driven 3D tilt: the card rotates in 3D towards the cursor
 * and springs back on leave. Disabled with reduced motion or on
 * coarse (touch) pointers.
 */
export function Tilt({
  children,
  className,
  max = 10,
}: {
  children: ReactNode;
  className?: string;
  max?: number;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(my, [0, 1], [max, -max]), { stiffness: 180, damping: 18 });
  const rotateY = useSpring(useTransform(mx, [0, 1], [-max, max]), { stiffness: 180, damping: 18 });

  const onMove = (e: React.MouseEvent) => {
    if (reduce) return;
    const el = ref.current;
    if (!el) return;
    if (typeof window !== "undefined" && !window.matchMedia("(pointer: fine)").matches) return;
    const r = el.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
  };
  const onLeave = () => {
    mx.set(0.5);
    my.set(0.5);
  };

  return (
    <div className={cn("perspective-1200", className)}>
      <motion.div
        ref={ref}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        style={reduce ? undefined : { rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="h-full w-full"
      >
        {children}
      </motion.div>
    </div>
  );
}

/** Infinite marquee strip (CSS animation, duplicated content). */
export function Marquee({
  items,
  className,
}: {
  items: string[];
  className?: string;
}) {
  const row = [...items, ...items];
  return (
    <div
      className={cn(
        "overflow-hidden border-y border-line bg-card py-3",
        className,
      )}
      aria-hidden
    >
      <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap">
        {row.map((item, i) => (
          <span key={i} className="flex items-center gap-8 text-sm font-semibold uppercase tracking-[0.2em] text-accent-dark">
            {item}
            <span className="text-[10px] text-muted">◆</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Deterministic golden particle field (pure CSS dots, no canvas,
 * no extra dependency). Positions come from a fixed pseudo-random
 * sequence so server and client render identically.
 */
export function GoldParticles({ count = 18, className }: { count?: number; className?: string }) {
  const dots = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const seed = (i * 2654435761) % 1000 / 1000;
        const seed2 = (i * 40503 + 7) % 1000 / 1000;
        return {
          left: `${Math.round(seed * 96 + 2)}%`,
          top: `${Math.round(seed2 * 88 + 4)}%`,
          size: 2 + Math.round(seed2 * 4),
          delay: `${(seed * 6).toFixed(1)}s`,
          duration: `${(5 + seed2 * 6).toFixed(1)}s`,
        };
      }),
    [count],
  );
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      {dots.map((d, i) => (
        <span
          key={i}
          className="animate-float-slow absolute rounded-full bg-accent"
          style={{
            left: d.left,
            top: d.top,
            width: d.size,
            height: d.size,
            opacity: 0.55,
            animationDelay: d.delay,
            animationDuration: d.duration,
          }}
        />
      ))}
    </div>
  );
}

/** Number that slides up when its value changes (totals, prices). */
export function RollingNumber({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <span className={cn("inline-block overflow-hidden align-baseline", className)}>
      <motion.span
        key={value}
        initial={reduce ? false : { y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, ease: EASE_OUT }}
        className="inline-block"
      >
        {value}
      </motion.span>
    </span>
  );
}
