import { NextRequest, NextResponse } from "next/server";
import { getCollection, COLLECTIONS, toClient } from "@/lib/db";
import { getCurrentUser } from "@/lib/require-admin";
import { reservationSchema } from "@/lib/validations";
import { MAX_RESERVATIONS_PER_SLOT } from "@/lib/types";
import type { Reservation } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Today's date in Dhaka (UTC+6), YYYY-MM-DD. */
function todayDhaka(): string {
  const now = new Date(Date.now() + 6 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

/**
 * GET /api/reservations — the signed-in customer's own reservations,
 * or a guest's by exact phone (?phone=01XXXXXXXXX). Newest first.
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  const phone = req.nextUrl.searchParams.get("phone")?.trim() ?? "";
  const col = await getCollection(COLLECTIONS.reservations);
  let query: Record<string, unknown>;
  if (user) {
    const or: Record<string, unknown>[] = [{ userId: user.id }];
    const userPhone = (user as { phone?: string }).phone;
    if (userPhone) or.push({ phone: userPhone });
    query = or.length > 1 ? { $or: or } : { userId: user.id };
  } else if (phone) {
    query = { phone };
  } else {
    return NextResponse.json(
      { error: "Sign in or provide your phone number to view reservations." },
      { status: 401 },
    );
  }
  const docs = await col.find(query).sort({ createdAt: -1 }).limit(50).toArray();
  return NextResponse.json({
    reservations: docs.map((d) => toClient(d) as unknown as Reservation),
  });
}

/**
 * POST /api/reservations — book a table. No payment. A date + time
 * slot accepts at most MAX_RESERVATIONS_PER_SLOT pending/confirmed
 * reservations; further bookings get 409 so a table is never
 * double-booked beyond capacity.
 */
export async function POST(req: NextRequest) {
  const body: unknown = await req.json().catch(() => null);
  const parsed = reservationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid reservation details." },
      { status: 400 },
    );
  }
  const data = parsed.data;
  if (data.date < todayDhaka()) {
    return NextResponse.json(
      { error: "Pick today or a future date." },
      { status: 400 },
    );
  }
  const user = await getCurrentUser();
  const col = await getCollection(COLLECTIONS.reservations);

  const taken = await col.countDocuments({
    date: data.date,
    time: data.time,
    status: { $in: ["pending", "confirmed"] },
  });
  if (taken >= MAX_RESERVATIONS_PER_SLOT) {
    return NextResponse.json(
      { error: "That time slot is fully booked. Please pick another time." },
      { status: 409 },
    );
  }

  const now = new Date().toISOString();
  const reservationDoc = {
    ...(user ? { userId: user.id } : {}),
    customerName: data.customerName,
    phone: data.phone,
    ...(data.email ? { email: data.email } : {}),
    date: data.date,
    time: data.time,
    guests: data.guests,
    ...(data.specialRequests?.trim() ? { specialRequests: data.specialRequests.trim() } : {}),
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };
  const result = await col.insertOne(reservationDoc);

  return NextResponse.json(
    {
      reservation: {
        id: result.insertedId.toHexString(),
        ...(user ? { userId: user.id } : {}),
        customerName: data.customerName,
        phone: data.phone,
        ...(data.email ? { email: data.email } : {}),
        date: data.date,
        time: data.time,
        guests: data.guests,
        ...(data.specialRequests?.trim() ? { specialRequests: data.specialRequests.trim() } : {}),
        status: "pending",
        createdAt: now,
        updatedAt: now,
      } as Reservation,
    },
    { status: 201 },
  );
}
