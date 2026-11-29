"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Multi-image uploader for the admin forms. Uploads to /api/upload
 * (Cloudinary when configured, local public/uploads/ otherwise).
 * The FIRST image is the product's main image — reorder with the
 * arrow buttons.
 */
export function ImageUploader({
  value,
  onChange,
  max = 5,
  label = "Images",
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  max?: number;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const remaining = max - value.length;

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const picked = [...files].slice(0, remaining);
    if (picked.length < files.length) {
      toast.info(`Only ${remaining} more image${remaining === 1 ? "" : "s"} can be added.`);
    }
    setUploading(true);
    try {
      const form = new FormData();
      for (const file of picked) form.append("images", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "Upload failed.";
        toast.error(msg);
        return;
      }
      const urls =
        data && typeof data === "object" && "urls" in data && Array.isArray(data.urls)
          ? (data.urls as unknown[]).filter((u): u is string => typeof u === "string")
          : [];
      const warning =
        data && typeof data === "object" && "warning" in data && typeof data.warning === "string"
          ? data.warning
          : undefined;
      if (urls.length > 0) {
        onChange([...value, ...urls]);
        toast.success(`${urls.length} image${urls.length === 1 ? "" : "s"} uploaded.`);
      }
      if (warning) toast.warning(warning, { duration: 6000 });
    } catch {
      toast.error("Upload failed. Check your connection and try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function move(index: number, direction: -1 | 1) {
    const next = [...value];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target] as string, next[index] as string];
    onChange(next);
  }

  function remove(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium">
        {label} <span className="font-normal text-muted">(first image is the main one)</span>
      </p>
      <div className="flex flex-wrap gap-3">
        {value.map((url, i) => (
          <div
            key={`${url}-${i}`}
            className={cn(
              "group relative h-28 w-28 overflow-hidden rounded-md border bg-card",
              i === 0 ? "border-accent ring-1 ring-ink" : "border-line",
            )}
          >
            <Image
              src={url}
              alt={`Product image ${i + 1}`}
              fill
              sizes="112px"
              className="object-cover"
              unoptimized={url.startsWith("/uploads/")}
            />
            {i === 0 && (
              <span className="absolute left-1 top-1 rounded-sm bg-night px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                Main
              </span>
            )}
            <button
              type="button"
              onClick={() => remove(i)}
              aria-label={`Remove image ${i + 1}`}
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-card/90 text-ink shadow-sm hover:bg-card"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
            <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-black/40 py-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                aria-label="Move image left"
                className="flex h-6 w-6 items-center justify-center rounded-sm bg-card/90 text-ink disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === value.length - 1}
                aria-label="Move image right"
                className="flex h-6 w-6 items-center justify-center rounded-sm bg-card/90 text-ink disabled:opacity-40"
              >
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </div>
        ))}
        {remaining > 0 && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="flex h-28 w-28 flex-col items-center justify-center gap-1 rounded-md border border-dashed border-line bg-card text-sm text-muted transition-colors hover:border-accent hover:text-ink"
          >
            {uploading ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
            ) : (
              <ImagePlus className="h-5 w-5" aria-hidden />
            )}
            {uploading ? "Uploading…" : "Add image"}
            <span className="text-[11px]">{remaining} left</span>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple={max > 1}
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />
      <p className="mt-2 text-xs text-muted">JPEG, PNG, WebP or AVIF — max 5 MB each.</p>
    </div>
  );
}
