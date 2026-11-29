import { cn } from "@/lib/utils";

/** Approximate swatch colours for product colour names. Unknown names
 *  fall back to a neutral grey so new seed colours never break the UI. */
export const COLOR_HEX: Record<string, string> = {
  black: "#111111",
  white: "#ffffff",
  beige: "#d8c8b5",
  navy: "#1f2a44",
  blue: "#3b6ea5",
  "light blue": "#a8c6e0",
  "bright blue": "#2563eb",
  yellow: "#f2c230",
  green: "#2f7d4f",
  olive: "#6b7c3f",
  red: "#c0392b",
  burgundy: "#6d1a2d",
  maroon: "#7a2e3a",
  pink: "#f2a7bb",
  lavender: "#c9b8e0",
  teal: "#2a7f7f",
  brown: "#7a5230",
  tan: "#c9a876",
  grey: "#9a9a9a",
  gray: "#9a9a9a",
  "light grey": "#d3d3d3",
  "light gray": "#d3d3d3",
};

export function colorHex(color: string): string {
  return COLOR_HEX[color.toLowerCase()] ?? "#9a9a9a";
}

interface ColorDotProps {
  color: string;
  selected?: boolean;
  size?: "sm" | "md";
  className?: string;
}

/** Circular colour swatch. Server-safe. */
export function ColorDot({ color, selected, size = "sm", className }: ColorDotProps) {
  return (
    <span
      className={cn(
        "inline-block shrink-0 rounded-full border",
        size === "sm" ? "h-4 w-4" : "h-6 w-6",
        selected ? "border-accent ring-2 ring-ink ring-offset-1" : "border-line",
        className,
      )}
      style={{ backgroundColor: colorHex(color) }}
      title={color}
      aria-label={`Colour ${color}`}
    />
  );
}
