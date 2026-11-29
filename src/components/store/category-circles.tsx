"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import type { Category } from "@/lib/types";
import { CategoryIcon } from "@/components/store/category-icons";
import { Stagger, StaggerItem } from "@/components/store/motion-kit";

/**
 * App-style category circles (the design target): icon in a gold
 * ring, label underneath. Horizontal scroll-snap on mobile.
 */
export function CategoryCircles({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;
  return (
    <Stagger className="flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none] sm:grid sm:grid-cols-6 sm:overflow-visible lg:grid-cols-12 [&::-webkit-scrollbar]:hidden">
      {categories.map((c) => (
        <StaggerItem key={c.id} className="shrink-0 sm:shrink">
          <Link
            href={`/products?category=${c.slug}`}
            className="group flex w-20 flex-col items-center gap-2 sm:w-auto"
          >
            <motion.span
              whileHover={{ y: -4, scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 350, damping: 18 }}
              className="flex h-16 w-16 items-center justify-center rounded-full border border-accent/35 bg-card text-accent shadow-card transition-colors group-hover:border-accent group-hover:bg-accent group-hover:text-black sm:h-[4.5rem] sm:w-[4.5rem]"
            >
              <CategoryIcon slug={c.slug} className="h-7 w-7" />
            </motion.span>
            <span className="text-center text-xs font-medium leading-tight text-ink transition-colors group-hover:text-accent sm:text-[13px]">
              {c.name}
            </span>
          </Link>
        </StaggerItem>
      ))}
    </Stagger>
  );
}
