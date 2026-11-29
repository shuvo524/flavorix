import { NextResponse } from "next/server";
import { getDashboardStats } from "@/app/admin/_lib/stats";
import { requireAdminApi } from "../_helpers";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const stats = await getDashboardStats();
    return NextResponse.json(stats);
  } catch {
    return NextResponse.json({ error: "Could not load dashboard stats." }, { status: 500 });
  }
}
