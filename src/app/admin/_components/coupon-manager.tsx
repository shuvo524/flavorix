"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { couponSchema, type CouponFormInput, type CouponFormValues } from "@/lib/admin-validations";
import { formatPrice } from "@/lib/format";
import type { Coupon } from "@/lib/types";
import { Badge } from "@/components/ui/label-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label-badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select-tabs";
import { ConfirmDialog } from "./confirm-dialog";

export function CouponManager() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Coupon | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CouponFormInput, unknown, CouponFormValues>({
    resolver: zodResolver(couponSchema),
    defaultValues: { code: "", type: "percent", value: 10, active: true },
  });
  const type = watch("type");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/coupons");
      const data: unknown = await res.json().catch(() => null);
      if (res.ok && data && typeof data === "object" && "coupons" in data) {
        setCoupons((data as { coupons: Coupon[] }).coupons);
      }
    } catch {
      toast.error("Could not load coupons.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function onSubmit(values: CouponFormValues) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "Could not create the coupon.";
        toast.error(msg);
        return;
      }
      toast.success(`Coupon ${values.code.toUpperCase()} created.`);
      reset({ code: "", type: "percent", value: 10, active: true });
      setDialogOpen(false);
      void load();
    } catch {
      toast.error("Could not create the coupon.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCoupon() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      const res = await fetch(`/api/admin/coupons/${deleting.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success(`Coupon ${deleting.code} deleted.`);
      setDeleting(null);
      void load();
    } catch {
      toast.error("Could not delete the coupon.");
    } finally {
      setDeleteBusy(false);
    }
  }

  async function toggleActive(coupon: Coupon) {
    const res = await fetch(`/api/admin/coupons/${coupon.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...coupon, active: !coupon.active }),
    });
    if (!res.ok) {
      toast.error("Could not update the coupon.");
      return;
    }
    toast.success(`Coupon ${coupon.active ? "deactivated" : "activated"}.`);
    void load();
  }

  return (
    <section className="rounded-lg border border-line bg-card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Coupons</h2>
          <p className="text-sm text-muted">Discount codes customers apply at checkout.</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" aria-hidden /> New coupon
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create coupon</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="coupon-code">Code *</Label>
                  <Input
                    id="coupon-code"
                    placeholder="WELCOME10"
                    className="uppercase"
                    {...register("code")}
                  />
                  {errors.code && <p className="mt-1 text-xs text-error">{errors.code.message}</p>}
                </div>
                <div>
                  <Label>Type *</Label>
                  <Select value={type} onValueChange={(v) => setValue("type", v as "percent" | "fixed")}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percent">Percent (%)</SelectItem>
                      <SelectItem value="fixed">Fixed amount (৳)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="coupon-value">Value *</Label>
                  <Input
                    id="coupon-value"
                    type="number"
                    min={0}
                    step={1}
                    {...register("value", { valueAsNumber: true })}
                  />
                  {errors.value && <p className="mt-1 text-xs text-error">{errors.value.message}</p>}
                </div>
                <div>
                  <Label htmlFor="coupon-min">Minimum order (৳)</Label>
                  <Input
                    id="coupon-min"
                    type="number"
                    min={0}
                    step={1}
                    placeholder="Optional"
                    {...register("minOrder", {
                      setValueAs: (v: string) => (v === "" ? undefined : Number(v)),
                    })}
                  />
                </div>
                {type === "percent" && (
                  <div>
                    <Label htmlFor="coupon-max">Max discount (৳)</Label>
                    <Input
                      id="coupon-max"
                      type="number"
                      min={0}
                      step={1}
                      placeholder="Optional cap"
                      {...register("maxDiscount", {
                        setValueAs: (v: string) => (v === "" ? undefined : Number(v)),
                      })}
                    />
                  </div>
                )}
                <div>
                  <Label htmlFor="coupon-expiry">Expiry date</Label>
                  <Input id="coupon-expiry" type="date" {...register("expiresAt")} />
                </div>
              </div>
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
                  Create coupon
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <p className="py-6 text-center text-sm text-muted">Loading coupons…</p>
      ) : coupons.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          No coupons yet. Create one to offer a discount.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <th className="px-2 py-2 font-medium">Code</th>
                <th className="px-2 py-2 font-medium">Discount</th>
                <th className="px-2 py-2 font-medium">Min order</th>
                <th className="px-2 py-2 font-medium">Expires</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id} className="border-b border-line last:border-0">
                  <td className="px-2 py-3 font-mono font-semibold">{c.code}</td>
                  <td className="px-2 py-3">
                    {c.type === "percent" ? `${c.value}%` : formatPrice(c.value)}
                    {c.maxDiscount ? ` (max ${formatPrice(c.maxDiscount)})` : ""}
                  </td>
                  <td className="px-2 py-3">{c.minOrder ? formatPrice(c.minOrder) : "—"}</td>
                  <td className="px-2 py-3">
                    {c.expiresAt
                      ? new Date(c.expiresAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "Never"}
                  </td>
                  <td className="px-2 py-3">
                    <button type="button" onClick={() => void toggleActive(c)} title="Toggle active">
                      <Badge variant={c.active ? "success" : "outline"}>
                        {c.active ? "Active" : "Inactive"}
                      </Badge>
                    </button>
                  </td>
                  <td className="px-2 py-3 text-right">
                    <Button variant="ghost" size="icon" aria-label={`Delete coupon ${c.code}`} onClick={() => setDeleting(c)}>
                      <Trash2 className="h-4 w-4 text-error" aria-hidden />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Delete coupon?"
        description={
          deleting
            ? `Coupon ${deleting.code} will stop working immediately. This cannot be undone.`
            : ""
        }
        onConfirm={() => void deleteCoupon()}
        loading={deleteBusy}
      />
    </section>
  );
}
