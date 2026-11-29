"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Plus, X } from "lucide-react";
import { productSchema, type ProductFormInput, type ProductFormValues } from "@/lib/admin-validations";
import { slugify } from "@/lib/format";
import type { Category, Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label-badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select-tabs";
import { ImageUploader } from "./image-uploader";

const SIZE_OPTIONS = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "2-3Y",
  "4-5Y",
  "6-7Y",
  "8-9Y",
  "36",
  "37",
  "38",
  "39",
  "40",
  "41",
  "42",
  "Free size",
];

const COLOR_PRESETS = [
  "Black",
  "White",
  "Navy",
  "Beige",
  "Brown",
  "Gray",
  "Blue",
  "Red",
  "Green",
  "Yellow",
  "Pink",
  "Lavender",
  "Teal",
  "Olive",
  "Maroon",
];

const FLAG_FIELDS = [
  { key: "isNew", label: "New arrival" },
  { key: "isBestSeller", label: "Best seller" },
  { key: "isTrending", label: "Trending" },
  { key: "isFeatured", label: "Featured" },
] as const;

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-error">{message}</p>;
}

export function ProductForm({
  product,
  categories,
}: {
  product?: Product;
  categories: Category[];
}) {
  const router = useRouter();
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [colorInput, setColorInput] = useState("");
  const [saving, setSaving] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: product
      ? {
          name: product.name,
          slug: product.slug,
          description: product.description,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          category: product.category,
          audience: product.audience,
          images: product.images,
          sizes: product.sizes,
          colors: product.colors,
          stock: product.stock,
          sku: product.sku,
          fabric: product.fabric ?? "",
          careInstructions: product.careInstructions ?? "",
          tags: product.tags,
          isNew: product.isNew ?? false,
          isBestSeller: product.isBestSeller ?? false,
          isTrending: product.isTrending ?? false,
          isFeatured: product.isFeatured ?? false,
        }
      : {
          name: "",
          slug: "",
          description: "",
          price: 0,
          compareAtPrice: undefined,
          category: "",
          audience: "unisex",
          images: [],
          sizes: [],
          colors: [],
          stock: 0,
          sku: "",
          fabric: "",
          careInstructions: "",
          tags: [],
          isNew: false,
          isBestSeller: false,
          isTrending: false,
          isFeatured: false,
        },
  });

  const images = watch("images");
  const sizes = watch("sizes");
  const colors = watch("colors");
  const tags = watch("tags") ?? [];

  function toggle(list: string[], item: string): string[] {
    return list.includes(item) ? list.filter((v) => v !== item) : [...list, item];
  }

  function addColor() {
    const value = colorInput.trim();
    if (!value) return;
    if (!colors.includes(value)) setValue("colors", [...colors, value], { shouldValidate: true });
    setColorInput("");
  }

  async function onSubmit(values: ProductFormValues) {
    setSaving(true);
    try {
      const res = await fetch(
        product ? `/api/admin/products/${product.id}` : "/api/admin/products",
        {
          method: product ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        },
      );
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "Could not save the product.";
        toast.error(msg);
        return;
      }
      toast.success(product ? "Product updated." : "Product created.");
      router.push("/admin/products");
      router.refresh();
    } catch {
      toast.error("Could not save the product. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-8">
      {/* Basics */}
      <section className="rounded-lg border border-line bg-card p-4 sm:p-6">
        <h2 className="mb-4 text-base font-semibold">Basics</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="name">Product name *</Label>
            <Input
              id="name"
              placeholder="e.g. Heavyweight Winter Hoodie"
              {...register("name", {
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  if (!slugTouched) setValue("slug", slugify(e.target.value), { shouldValidate: true });
                },
              })}
            />
            <FieldError message={errors.name?.message} />
          </div>
          <div>
            <Label htmlFor="slug">Slug *</Label>
            <Input
              id="slug"
              placeholder="heavyweight-winter-hoodie"
              {...register("slug", { onChange: () => setSlugTouched(true) })}
            />
            <FieldError message={errors.slug?.message} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              rows={4}
              placeholder="Fabric, fit, feel — what makes this piece worth buying?"
              {...register("description")}
            />
            <FieldError message={errors.description?.message} />
          </div>
          <div>
            <Label htmlFor="sku">SKU *</Label>
            <Input id="sku" placeholder="VL-HOODIE-001" {...register("sku")} />
            <FieldError message={errors.sku?.message} />
          </div>
          <div>
            <Label htmlFor="tags">Tags (comma separated)</Label>
            <Input
              id="tags"
              placeholder="winter, hoodie, cotton"
              value={tags.join(", ")}
              onChange={(e) =>
                setValue(
                  "tags",
                  e.target.value
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                  { shouldValidate: true },
                )
              }
            />
          </div>
        </div>
      </section>

      {/* Price & inventory */}
      <section className="rounded-lg border border-line bg-card p-4 sm:p-6">
        <h2 className="mb-4 text-base font-semibold">Price &amp; inventory</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="price">Price (৳) *</Label>
            <Input id="price" type="number" min={0} step={1} {...register("price", { valueAsNumber: true })} />
            <FieldError message={errors.price?.message} />
          </div>
          <div>
            <Label htmlFor="compareAtPrice">Compare-at price (৳)</Label>
            <Input
              id="compareAtPrice"
              type="number"
              min={0}
              step={1}
              placeholder="Optional — shows a discount"
              {...register("compareAtPrice", {
                setValueAs: (v: string) => (v === "" ? undefined : Number(v)),
              })}
            />
            <FieldError message={errors.compareAtPrice?.message} />
          </div>
          <div>
            <Label htmlFor="stock">Stock *</Label>
            <Input id="stock" type="number" min={0} step={1} {...register("stock", { valueAsNumber: true })} />
            <FieldError message={errors.stock?.message} />
          </div>
        </div>
      </section>

      {/* Classification */}
      <section className="rounded-lg border border-line bg-card p-4 sm:p-6">
        <h2 className="mb-4 text-base font-semibold">Classification</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Category *</Label>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.slug}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError message={errors.category?.message} />
          </div>
          <div>
            <Label>Audience *</Label>
            <Controller
              control={control}
              name="audience"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an audience" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="men">Men</SelectItem>
                    <SelectItem value="women">Women</SelectItem>
                    <SelectItem value="kids">Kids</SelectItem>
                    <SelectItem value="unisex">Unisex</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError message={errors.audience?.message} />
          </div>
          <div>
            <Label htmlFor="fabric">Fabric</Label>
            <Input id="fabric" placeholder="e.g. Heavy cotton fleece, 320 GSM" {...register("fabric")} />
            <FieldError message={errors.fabric?.message} />
          </div>
          <div>
            <Label htmlFor="careInstructions">Care instructions</Label>
            <Input id="careInstructions" placeholder="e.g. Machine wash cold" {...register("careInstructions")} />
            <FieldError message={errors.careInstructions?.message} />
          </div>
        </div>

        <div className="mt-5">
          <p className="mb-2 text-sm font-medium">Sizes *</p>
          <div className="flex flex-wrap gap-2">
            {SIZE_OPTIONS.map((size) => {
              const active = sizes.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setValue("sizes", toggle(sizes, size), { shouldValidate: true })}
                  aria-pressed={active}
                  className={cn(
                    "min-h-10 rounded-md border px-3 text-sm font-medium transition-colors",
                    active ? "border-accent bg-accent text-black" : "border-line bg-card text-ink hover:border-accent",
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
          <FieldError message={errors.sizes?.message} />
        </div>

        <div className="mt-5">
          <p className="mb-2 text-sm font-medium">Colours *</p>
          <div className="flex flex-wrap gap-2">
            {COLOR_PRESETS.map((color) => {
              const active = colors.includes(color);
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => setValue("colors", toggle(colors, color), { shouldValidate: true })}
                  aria-pressed={active}
                  className={cn(
                    "min-h-10 rounded-md border px-3 text-sm font-medium transition-colors",
                    active ? "border-accent bg-accent text-black" : "border-line bg-card text-ink hover:border-accent",
                  )}
                >
                  {color}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex max-w-xs gap-2">
            <Input
              placeholder="Add a custom colour"
              value={colorInput}
              onChange={(e) => setColorInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addColor();
                }
              }}
            />
            <Button type="button" variant="outline" onClick={addColor} aria-label="Add colour">
              <Plus className="h-4 w-4" aria-hidden />
            </Button>
          </div>
          {colors.filter((c) => !COLOR_PRESETS.includes(c)).length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {colors
                .filter((c) => !COLOR_PRESETS.includes(c))
                .map((color) => (
                  <span
                    key={color}
                    className="inline-flex items-center gap-1 rounded-md border border-accent bg-night px-2 py-1 text-xs font-medium text-white"
                  >
                    {color}
                    <button
                      type="button"
                      onClick={() => setValue("colors", colors.filter((c) => c !== color), { shouldValidate: true })}
                      aria-label={`Remove colour ${color}`}
                    >
                      <X className="h-3 w-3" aria-hidden />
                    </button>
                  </span>
                ))}
            </div>
          )}
          <FieldError message={errors.colors?.message} />
        </div>

        <div className="mt-5">
          <p className="mb-2 text-sm font-medium">Flags</p>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            {FLAG_FIELDS.map(({ key, label }) => (
              <label key={key} className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-black" {...register(key)} />
                {label}
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Images */}
      <section className="rounded-lg border border-line bg-card p-4 sm:p-6">
        <ImageUploader
          value={images}
          onChange={(urls) => setValue("images", urls, { shouldValidate: true })}
          max={5}
        />
        <FieldError message={errors.images?.message} />
      </section>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {saving ? "Saving…" : product ? "Save changes" : "Create product"}
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={() => router.push("/admin/products")}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
