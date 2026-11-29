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

const PORTION_OPTIONS = ["Regular", "Large"];

const SPICE_OPTIONS = ["mild", "medium", "hot"] as const;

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
  const [extraLabel, setExtraLabel] = useState("");
  const [extraPrice, setExtraPrice] = useState("");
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
          largePriceDelta: product.largePriceDelta,
          spiceLevels: product.spiceLevels ?? [],
          extras: product.extras ?? [],
          prepTimeMinutes: product.prepTimeMinutes,
          stock: product.stock,
          sku: product.sku,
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
          largePriceDelta: undefined,
          spiceLevels: [],
          extras: [],
          prepTimeMinutes: undefined,
          stock: 0,
          sku: "",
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
  const spiceLevels = watch("spiceLevels") ?? [];
  const extras = watch("extras") ?? [];
  const tags = watch("tags") ?? [];

  function toggle(list: string[], item: string): string[] {
    return list.includes(item) ? list.filter((v) => v !== item) : [...list, item];
  }

  function addExtra() {
    const label = extraLabel.trim();
    const price = Number(extraPrice);
    if (!label || Number.isNaN(price) || price < 0) return;
    const id = slugify(label) || `extra-${extras.length + 1}`;
    if (extras.some((e) => e.id === id)) return;
    setValue("extras", [...extras, { id, label, price }], { shouldValidate: true });
    setExtraLabel("");
    setExtraPrice("");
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
            : "Could not save the food.";
        toast.error(msg);
        return;
      }
      toast.success(product ? "Food updated." : "Food created.");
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
            <Label htmlFor="name">Food name *</Label>
            <Input
              id="name"
              placeholder="e.g. Classic Burger"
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
              placeholder="classic-burger"
              {...register("slug", { onChange: () => setSlugTouched(true) })}
            />
            <FieldError message={errors.slug?.message} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              rows={4}
              placeholder="Taste, ingredients — what makes this dish worth ordering?"
              {...register("description")}
            />
            <FieldError message={errors.description?.message} />
          </div>
          <div>
            <Label htmlFor="sku">SKU *</Label>
            <Input id="sku" placeholder="FL-BURGER-001" {...register("sku")} />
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
          <div>
            <Label htmlFor="largePriceDelta">Large portion extra (৳)</Label>
            <Input
              id="largePriceDelta"
              type="number"
              min={0}
              step={1}
              placeholder="Default 80"
              {...register("largePriceDelta", {
                setValueAs: (v: string) => (v === "" ? undefined : Number(v)),
              })}
            />
            <FieldError message={errors.largePriceDelta?.message} />
          </div>
          <div>
            <Label htmlFor="prepTimeMinutes">Prep time (minutes)</Label>
            <Input
              id="prepTimeMinutes"
              type="number"
              min={1}
              max={240}
              step={1}
              placeholder="e.g. 15"
              {...register("prepTimeMinutes", {
                setValueAs: (v: string) => (v === "" ? undefined : Number(v)),
              })}
            />
            <FieldError message={errors.prepTimeMinutes?.message} />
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
            <Label htmlFor="careInstructions">Serving note</Label>
            <Input id="careInstructions" placeholder="e.g. Best enjoyed fresh and hot" {...register("careInstructions")} />
            <FieldError message={errors.careInstructions?.message} />
          </div>
        </div>

        <div className="mt-5">
          <p className="mb-2 text-sm font-medium">Portions *</p>
          <div className="flex flex-wrap gap-2">
            {PORTION_OPTIONS.map((size) => {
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
          <p className="mb-2 text-sm font-medium">Spice levels</p>
          <p className="mb-2 text-xs text-muted">
            Leave all off for foods that are not spicy (drinks, desserts, coffee).
          </p>
          <div className="flex flex-wrap gap-2">
            {SPICE_OPTIONS.map((level) => {
              const active = spiceLevels.includes(level);
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() =>
                    setValue(
                      "spiceLevels",
                      toggle(spiceLevels, level) as ("mild" | "medium" | "hot")[],
                      { shouldValidate: true },
                    )
                  }
                  aria-pressed={active}
                  className={cn(
                    "min-h-10 rounded-md border px-3 text-sm font-medium capitalize transition-colors",
                    active ? "border-accent bg-accent text-black" : "border-line bg-card text-ink hover:border-accent",
                  )}
                >
                  {level}
                </button>
              );
            })}
          </div>
          <FieldError message={errors.spiceLevels?.message} />
        </div>

        <div className="mt-5">
          <p className="mb-2 text-sm font-medium">Extras (paid add-ons)</p>
          <div className="flex max-w-md gap-2">
            <Input
              placeholder="Extra name, e.g. Extra Cheese"
              value={extraLabel}
              onChange={(e) => setExtraLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addExtra();
                }
              }}
            />
            <Input
              placeholder="৳"
              type="number"
              min={0}
              className="w-24"
              value={extraPrice}
              onChange={(e) => setExtraPrice(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addExtra();
                }
              }}
            />
            <Button type="button" variant="outline" onClick={addExtra} aria-label="Add extra">
              <Plus className="h-4 w-4" aria-hidden />
            </Button>
          </div>
          {extras.length > 0 && (
            <ul className="mt-2 space-y-1">
              {extras.map((extra) => (
                <li
                  key={extra.id}
                  className="flex max-w-md items-center justify-between rounded-md border border-line bg-paper px-3 py-2 text-sm"
                >
                  <span>
                    {extra.label} <span className="text-muted">+৳{extra.price}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setValue("extras", extras.filter((e) => e.id !== extra.id), { shouldValidate: true })
                    }
                    aria-label={`Remove extra ${extra.label}`}
                    className="rounded p-1 text-muted hover:text-error"
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <FieldError message={errors.extras?.message} />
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
          {saving ? "Saving…" : product ? "Save changes" : "Create food"}
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={() => router.push("/admin/products")}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
