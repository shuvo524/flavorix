"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CalendarCheck, Clock } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { MAX_RESERVATION_GUESTS, RESERVATION_TIME_SLOTS, type Reservation } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label-badge";
import { EASE_OUT, Reveal } from "@/components/store/motion-kit";

/** Today's date in Dhaka (UTC+6), YYYY-MM-DD — the earliest bookable date. */
function todayDhaka(): string {
  return new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending confirmation",
  confirmed: "Confirmed",
  rejected: "Declined",
  cancelled: "Cancelled",
};

export default function ReservationsPage() {
  const reduceMotion = useReducedMotion();
  const { data: session } = useSession();
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [date, setDate] = useState(todayDhaka());
  const [time, setTime] = useState<string>(RESERVATION_TIME_SLOTS[6]);
  const [guests, setGuests] = useState(2);
  const [specialRequests, setSpecialRequests] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [mine, setMine] = useState<Reservation[]>([]);
  const [lookupPhone, setLookupPhone] = useState("");
  const [loadingMine, setLoadingMine] = useState(false);

  // Prefill from the signed-in account.
  useEffect(() => {
    if (!session?.user) return;
    const user = session.user as typeof session.user & { phone?: string };
    if (user.name) setCustomerName(user.name);
    if (user.email) setEmail(user.email);
    if (user.phone) {
      setPhone(user.phone);
      setLookupPhone(user.phone);
    }
  }, [session]);

  const loadMine = async (phoneToUse: string) => {
    if (!phoneToUse.trim()) return;
    setLoadingMine(true);
    try {
      const res = await fetch(`/api/reservations?phone=${encodeURIComponent(phoneToUse.trim())}`);
      const data = (await res.json()) as { reservations?: Reservation[]; error?: string };
      if (res.ok) setMine(data.reservations ?? []);
      else toast.error(data.error ?? "Could not load your reservations.");
    } catch {
      toast.error("Could not load your reservations.");
    } finally {
      setLoadingMine(false);
    }
  };

  // Signed-in customers see their reservations automatically.
  useEffect(() => {
    if (session?.user) void loadMine(lookupPhone || phone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          phone,
          ...(email.trim() ? { email: email.trim() } : {}),
          date,
          time,
          guests,
          ...(specialRequests.trim() ? { specialRequests: specialRequests.trim() } : {}),
        }),
      });
      const data = (await res.json()) as { error?: string; reservation?: Reservation };
      if (!res.ok) {
        toast.error(data.error ?? "Could not book your table.");
        return;
      }
      toast.success("Table requested!", {
        description: "We will confirm your reservation shortly.",
      });
      setSpecialRequests("");
      if (data.reservation) setMine((m) => [data.reservation as Reservation, ...m]);
    } catch {
      toast.error("Could not book your table. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const cancel = async (id: string) => {
    const res = await fetch(`/api/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "cancelled" }),
    });
    const data = (await res.json()) as { error?: string; reservation?: Reservation };
    if (!res.ok) {
      toast.error(data.error ?? "Could not cancel the reservation.");
      return;
    }
    if (data.reservation) {
      setMine((m) => m.map((r) => (r.id === id ? data.reservation as Reservation : r)));
    }
    toast.success("Reservation cancelled.");
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Reveal>
        <h1 className="font-display text-3xl font-bold text-ink">Reserve a Table</h1>
        <p className="mt-1 text-sm text-muted">
          Plan your visit for an unforgettable dining experience. No payment needed — pay at the
          restaurant.
        </p>
      </Reveal>

      <Reveal delay={0.08}>
      <form
        onSubmit={submit}
        className="mt-6 grid gap-4 rounded-lg border border-line bg-card p-5 sm:grid-cols-2 sm:p-6"
      >
        <div>
          <Label htmlFor="res-name">Your name *</Label>
          <Input
            id="res-name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            required
            minLength={2}
            maxLength={100}
            placeholder="e.g. Shuvo Das"
          />
        </div>
        <div>
          <Label htmlFor="res-phone">Phone *</Label>
          <Input
            id="res-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            inputMode="tel"
            placeholder="01XXXXXXXXX"
          />
        </div>
        <div>
          <Label htmlFor="res-email">Email (optional)</Label>
          <Input
            id="res-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <Label htmlFor="res-guests">Guests *</Label>
          <Input
            id="res-guests"
            type="number"
            min={1}
            max={MAX_RESERVATION_GUESTS}
            value={guests}
            onChange={(e) => setGuests(Math.max(1, Math.min(MAX_RESERVATION_GUESTS, Number(e.target.value) || 1)))}
            required
          />
        </div>
        <div>
          <Label htmlFor="res-date">Date *</Label>
          <Input
            id="res-date"
            type="date"
            min={todayDhaka()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="res-time">Time *</Label>
          <select
            id="res-time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="h-10 w-full rounded-md border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-accent"
            required
          >
            {RESERVATION_TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="res-requests">Special requests (optional)</Label>
          <Textarea
            id="res-requests"
            rows={3}
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            maxLength={500}
            placeholder="Birthday, window seat, wheelchair access…"
          />
        </div>
        <div className="sm:col-span-2">
          <motion.div whileTap={{ scale: 0.97 }} className="w-fit">
            <Button type="submit" size="lg" disabled={submitting}>
              <CalendarCheck className="h-4 w-4" />
              {submitting ? "Booking…" : "Book my table"}
            </Button>
          </motion.div>
        </div>
      </form>
      </Reveal>

      {/* My reservations */}
      <section className="mt-10" aria-labelledby="my-reservations-heading">
        <h2 id="my-reservations-heading" className="font-display text-xl font-bold text-ink">
          My reservations
        </h2>
        {!session?.user && (
          <form
            className="mt-3 flex max-w-md gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void loadMine(lookupPhone);
            }}
          >
            <Input
              placeholder="Enter your phone number to look up"
              value={lookupPhone}
              onChange={(e) => setLookupPhone(e.target.value)}
              inputMode="tel"
            />
            <Button type="submit" variant="outline" disabled={loadingMine}>
              {loadingMine ? "Loading…" : "Find"}
            </Button>
          </form>
        )}
        {mine.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No reservations yet.</p>
        ) : (
          <motion.ul layout className="mt-4 space-y-3">
            <AnimatePresence initial={false}>
            {mine.map((r) => (
              <motion.li
                key={r.id}
                layout
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, x: -40 }}
                transition={{ duration: 0.3, ease: EASE_OUT }}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-card p-4"
              >
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
                    <Clock className="h-4 w-4 text-muted" aria-hidden />
                    {new Date(`${r.date}T00:00:00`).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}{" "}
                    · {r.time} · {r.guests} {r.guests === 1 ? "guest" : "guests"}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {STATUS_LABELS[r.status] ?? r.status}
                    {r.specialRequests ? ` · ${r.specialRequests}` : ""}
                  </p>
                </div>
                {(r.status === "pending" || r.status === "confirmed") && session?.user && (
                  <Button type="button" variant="outline" size="sm" onClick={() => void cancel(r.id)}>
                    Cancel
                  </Button>
                )}
              </motion.li>
            ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </section>

      <p className="mt-8 text-xs text-muted">
        Opening hours 10:00–23:00 daily. For parties over {MAX_RESERVATION_GUESTS}, please call the
        restaurant.
      </p>
    </div>
  );
}
