"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { bannerSchema, type BannerFormInput, type BannerFormValues } from "@/lib/admin-validations";
import type { Banner } from "@/lib/types";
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
import { ConfirmDialog } from "./confirm-dialog";
import { ImageUploader } from "./image-uploader";

const POSITION_LABELS: Record<Banner["position"], string> = {
  hero: "Hero",
  promo: "Promo",
  featured: "Featured",
};

export function BannerManager() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Banner | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<BannerFormInput, unknown, BannerFormValues>({
    resolver: zodResolver(bannerSchema),
    defaultValues: { title: "", image: "", position: "promo", active: true },
  });
  const position = watch("position");
  const image = watch("image");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/banners");
      const data: unknown = await res.json().catch(() => null);
      if (res.ok && data && typeof data === "object" && "banners" in data) {
        setBanners((data as { banners: Banner[] }).banners);
      }
    } catch {
      toast.error("Could not load banners.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function onSubmit(values: BannerFormValues) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "Could not create the banner.";
        toast.error(msg);
        return;
      }
      toast.success("Banner created.");
      reset({ title: "", image: "", position: "promo", active: true });
      setDialogOpen(false);
      void load();
    } catch {
      toast.error("Could not create the banner.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteBanner() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      const res = await fetch(`/api/admin/banners/${deleting.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Banner deleted.");
      setDeleting(null);
      void load();
    } catch {
      toast.error("Could not delete the banner.");
    } finally {
      setDeleteBusy(false);
    }
  }

  async function toggleActive(banner: Banner) {
    const res = await fetch(`/api/admin/banners/${banner.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...banner, active: !banner.active }),
    });
    if (!res.ok) {
      toast.error("Could not update the banner.");
      return;
    }
    toast.success(`Banner ${banner.active ? "deactivated" : "activated"}.`);
    void load();
  }

  return (
    <section className="rounded-lg border border-line bg-card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Homepage banners</h2>
          <p className="text-sm text-muted">Hero, promo and featured banners on the storefront.</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" aria-hidden /> New banner
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create banner</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
              <div>
                <Label htmlFor="banner-title">Title *</Label>
                <Input id="banner-title" placeholder="WINTER COLLECTION" {...register("title")} />
                {errors.title && <p className="mt-1 text-xs text-error">{errors.title.message}</p>}
              </div>
              <div>
                <Label htmlFor="banner-subtitle">Subtitle</Label>
                <Textarea id="banner-subtitle" rows={2} placeholder="Up to 20% off jackets and hoodies" {...register("subtitle")} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="banner-cta-label">Button label</Label>
                  <Input id="banner-cta-label" placeholder="SHOP NOW" {...register("ctaLabel")} />
                </div>
                <div>
                  <Label htmlFor="banner-cta-href">Button link</Label>
                  <Input id="banner-cta-href" placeholder="/products?category=jackets" {...register("ctaHref")} />
                </div>
              </div>
              <div>
                <Label>Position *</Label>
                <Select
                  value={position}
                  onValueChange={(v) => setValue("position", v as Banner["position"])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hero">Hero</SelectItem>
                    <SelectItem value="promo">Promo</SelectItem>
                    <SelectItem value="featured">Featured</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <ImageUploader
                value={image ? [image] : []}
                onChange={(urls) => setValue("image", urls[0] ?? "", { shouldValidate: true })}
                max={1}
                label="Banner image"
              />
              {errors.image && <p className="mt-1 text-xs text-error">{errors.image.message}</p>}
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-black" {...register("active")} />
                Active
              </label>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  Create banner
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <p className="py-6 text-center text-sm text-muted">Loading banners…</p>
      ) : banners.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          No banners yet. Create one to promote a collection.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {banners.map((b) => (
            <article key={b.id} className="overflow-hidden rounded-lg border border-line">
              <div className="relative aspect-[16/7] bg-paper">
                <Image src={b.image} alt={b.title} fill sizes="(max-width: 640px) 100vw, 50vw" className="object-cover" unoptimized={b.image.startsWith("/uploads/")} />
              </div>
              <div className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold">{b.title}</h3>
                  <button type="button" onClick={() => void toggleActive(b)} title="Toggle active">
                    <Badge variant={b.active ? "success" : "outline"}>
                      {b.active ? "Active" : "Inactive"}
                    </Badge>
                  </button>
                </div>
                {b.subtitle && <p className="text-sm text-muted">{b.subtitle}</p>}
                <div className="flex items-center justify-between">
                  <Badge variant="beige">{POSITION_LABELS[b.position]}</Badge>
                  <Button variant="ghost" size="icon" aria-label={`Delete banner ${b.title}`} onClick={() => setDeleting(b)}>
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
        title="Delete banner?"
        description={
          deleting ? `“${deleting.title}” will be removed from the storefront. This cannot be undone.` : ""
        }
        onConfirm={() => void deleteBanner()}
        loading={deleteBusy}
      />
    </section>
  );
}
