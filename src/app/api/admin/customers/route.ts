import { NextResponse } from "next/server";
import { getCustomersWithOrders } from "@/app/admin/_lib/stats";
import { jsonError, requireAdminApi } from "../_helpers";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const customers = await getCustomersWithOrders();
    return NextResponse.json({ customers });
  } catch {
    return jsonError("Could not load customers.", 500);
  }
}
