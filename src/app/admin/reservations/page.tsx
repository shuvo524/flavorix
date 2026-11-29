import type { Metadata } from "next";
import { ReservationsTable } from "../_components/reservations-table";

export const metadata: Metadata = { title: "Reservations" };

export default function AdminReservationsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reservations</h1>
        <p className="mt-1 text-sm text-muted">
          Confirm or decline table bookings. A date + time slot holds at most 8 reservations.
        </p>
      </div>
      <ReservationsTable />
    </div>
  );
}
