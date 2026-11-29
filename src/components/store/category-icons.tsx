"use client";

import {
  Beef,
  CakeSlice,
  Coffee,
  Cookie,
  Croissant,
  CupSoda,
  Drumstick,
  IceCreamCone,
  Pizza,
  Sandwich,
  Soup,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

/** Category slug → icon, shared by the homepage circles and menu pills. */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  burgers: Sandwich,
  pizza: Pizza,
  pasta: Soup,
  chicken: Drumstick,
  biriyani: Beef,
  "thai-food": UtensilsCrossed,
  "chinese-food": Soup,
  "fast-food": Croissant,
  snacks: Cookie,
  coffee: Coffee,
  drinks: CupSoda,
  desserts: CakeSlice,
};

export function CategoryIcon({
  slug,
  className,
}: {
  slug: string;
  className?: string;
}) {
  const Icon = CATEGORY_ICONS[slug] ?? IceCreamCone;
  return <Icon className={className} aria-hidden />;
}
