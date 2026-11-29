"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { categorySchema, type CategoryFormValues } from "@/lib/admin-validations";
import { slugify } from "@/lib/format";
import type { Category } from "@/lib/types";
import { Badge } from "@/components/ui/label-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label-badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select-tabs";
import { ConfirmDialog } from "../_components/confirm-dialog";
import { ImageUploader } from "../_components/image-uploader";

const AUDIENCE_LABELS: Record<Category["audience"], string> = {
  men: "Men",
  women: "Women",
  kids: "Kids",
  unisex: "Unisex",
  all: "All",
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", slug: "", audience: "all", image: "", description: "" },
  });
  const audience = watch("audience");
  const image = watch("image");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/categories");
      const data: unknown = await res.json().catch(() => null);
      if (res.ok && data && typeof data === "object" && "categories" in data) {
        setCategories((data as { categories: Category[] }).categories);
      }
    } catch {
      toast.error("Could not load categories.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function openCreate() {
    setEditing(null);
    setSlugTouched(false);
    reset({ name: "", slug: "", audience: "all", image: "", description: "" });
    setDialogOpen(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setSlugTouched(true);
    reset({
      name: category.name,
      slug: category.slug,
      audience: category.audience,
      image: category.image,
      description: category.description ?? "",
    });
    setDialogOpen(true);
  }

  async function onSubmit(values: CategoryFormValues) {
    setSaving(true);
    try {
      const res = await fetch(
        editing ? `/api/admin/categories/${editing.id}` : "/api/admin/categories",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        },
      );
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "Could not save the category.";
        toast.error(msg);
        return;
      }
      toast.success(editing ? "Category updated." : "Category created.");
      setDialogOpen(false);
      void load();
    } catch {
      toast.error("Could not save the category.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      const res = await fetch(`/api/admin/categories/${deleting.id}`, { method: "DELETE" });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "Could not delete the category.";
        toast.error(msg);
        return;
      }
      toast.success(`Category “${deleting.name}” deleted.`);
      setDeleting(null);
      void load();
    } catch {
      toast.error("Could not delete the category.");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
          <p className="mt-1 text-sm text-muted">Group products so customers can browse them.</p>
        </div>
        <Dialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) setEditing(null);
          }}
        >
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden /> New category
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit category" : "New category"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
              <div>
                <Label htmlFor="category-name">Name *</Label>
                <Input
                  id="category-name"
                  placeholder="Hoodies"
                  {...register("name", {
                    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                      if (!slugTouched) {
                        setValue("slug", slugify(e.target.value), { shouldValidate: true });
                      }
                    },
                  })}
                />
                {errors.name && <p className="mt-1 text-xs text-error">{errors.name.message}</p>}
              </div>
              <div>
                <Label htmlFor="category-slug">Slug *</Label>
                <Input
                  id="category-slug"
                  placeholder="hoodies"
                  {...register("slug", { onChange: () => setSlugTouched(true) })}
                />
                {errors.slug && <p className="mt-1 text-xs text-error">{errors.slug.message}</p>}
              </div>
              <div>
                <Label>Audience *</Label>
                <Select
                  value={audience}
                  onValueChange={(v) => setValue("audience", v as Category["audience"])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="men">Men</SelectItem>
                    <SelectItem value="women">Women</SelectItem>
                    <SelectItem value="kids">Kids</SelectItem>
                    <SelectItem value="unisex">Unisex</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="category-description">Description</Label>
                <Textarea id="category-description" rows={2} {...register("description")} />
              </div>
              <ImageUploader
                value={image ? [image] : []}
                onChange={(urls) => setValue("image", urls[0] ?? "", { shouldValidate: true })}
                max={1}
                label="Category image"
              />
              {errors.image && <p className="mt-1 text-xs text-error">{errors.image.message}</p>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  {editing ? "Save changes" : "Create category"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-muted">Loading categories…</p>
      ) : categories.length === 0 ? (
        <div className="rounded-lg border border-line bg-card px-4 py-10 text-center text-sm text-muted">
          No categories yet. Create one to start organising products.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <article key={category.id} className="overflow-hidden rounded-lg border border-line bg-card">
              <div className="relative aspect-[16/9] bg-paper">
                <Image
                  src={category.image}
                  alt={category.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover"
                  unoptimized={category.image.startsWith("/uploads/")}
                />
              </div>
              <div className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold">{category.name}</h2>
                  <Badge variant="beige">{AUDIENCE_LABELS[category.audience]}</Badge>
                </div>
                {category.description && <p className="text-sm text-muted">{category.description}</p>}
                <p className="text-xs text-muted">
                  /{category.slug} · {category.productCount ?? 0} product
                  {(category.productCount ?? 0) === 1 ? "" : "s"}
                </p>
                <div className="flex justify-end gap-1 pt-1">
                  <Button variant="ghost" size="icon" aria-label={`Edit ${category.name}`} onClick={() => openEdit(category)}>
                    <Pencil className="h-4 w-4" aria-hidden />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label={`Delete ${category.name}`} onClick={() => setDeleting(category)}>
                    <Trash2 className="h-4 w-4 text-error" aria-hidden />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Delete category?"
        description={
          deleting
            ? `“${deleting.name}” will be deleted. Categories with products cannot be deleted — move those products first.`
            : ""
        }
        onConfirm={() => void deleteCategory()}
        loading={deleteBusy}
      />
    </div>
  );
}
