"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { Reservation, ReservationStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select-tabs";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<ReservationStatus, string> = {
  pending: "bg-beige/40 text-ink",
  confirmed: "bg-success/15 text-success",
  rejected: "bg-error/10 text-error",
  cancelled: "bg-paper text-muted",
};

interface ReservationsResponse {
  reservations: Reservation[];
  total: number;
  page: number;
  totalPages: number;
}

export function ReservationsTable() {
  const [data, setData] = useState<ReservationsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("all");
  const [date, setDate] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [acting, setActing] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (status !== "all") params.set("status", status);
      if (date) params.set("date", date);
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/admin/reservations?${params.toString()}`);
      const body = (await res.json()) as ReservationsResponse & { error?: string };
      if (!res.ok) throw new Error(body.error ?? "Failed to load reservations.");
      setData(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load reservations.");
    } finally {
      setLoading(false);
    }
  }, [page, status, date, q]);

  useEffect(() => {
    void load();
  }, [load]);

  const setReservationStatus = async (id: string, next: ReservationStatus) => {
    setActing(id);
    try {
      const res = await fetch(`/api/admin/reservations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const body = (await res.json()) as { error?: string; reservation?: Reservation };
      if (!res.ok) throw new Error(body.error ?? "Could not update the reservation.");
      toast.success(`Reservation ${next}.`);
      setData((d) =>
        d
          ? {
              ...d,
              reservations: d.reservations.map((r) =>
                r.id === id ? (body.reservation as Reservation) : r,
              ),
            }
          : d,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update the reservation.");
    } finally {
      setActing(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="rejected">Declined</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
        <Input
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setPage(1);
          }}
          className="w-44"
          aria-label="Filter by date"
        />
        <Input
          placeholder="Search name or phone"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          className="w-56"
        />
      </div>

      {loading ? (
        <p className="py-6 text-center text-sm text-muted">Loading reservations…</p>
      ) : error ? (
        <p className="py-6 text-center text-sm text-error">{error}</p>
      ) : !data || data.reservations.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">No reservations found.</p>
      ) : (
        <>
          <ul className="space-y-3">
            {data.reservations.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-card p-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    {r.customerName} · {r.guests} {r.guests === 1 ? "guest" : "guests"}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {r.date} · {r.time} · {r.phone}
                    {r.email ? ` · ${r.email}` : ""}
                  </p>
                  {r.specialRequests && (
                    <p className="mt-0.5 text-xs text-muted">“{r.specialRequests}”</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-medium capitalize",
                      STATUS_STYLES[r.status],
                    )}
                  >
                    {r.status === "rejected" ? "Declined" : r.status}
                  </span>
                  {r.status === "pending" && (
                    <>
                      <Button
                        size="sm"
                        disabled={acting === r.id}
                        onClick={() => void setReservationStatus(r.id, "confirmed")}
                      >
                        Confirm
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={acting === r.id}
                        onClick={() => void setReservationStatus(r.id, "rejected")}
                      >
                        Decline
                      </Button>
                    </>
                  )}
                  {(r.status === "pending" || r.status === "confirmed") && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={acting === r.id}
                      onClick={() => void setReservationStatus(r.id, "cancelled")}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between text-sm text-muted">
            <span>
              Page {data.page} of {data.totalPages} ({data.total} reservations)
            </span>
            <span className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={data.page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={data.page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </span>
          </div>
        </>
      )}
    </div>
  );
}
