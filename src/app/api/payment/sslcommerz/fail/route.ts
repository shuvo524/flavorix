/**
 * POST /api/payment/sslcommerz/fail — SSLCommerz redirects here when a
 * payment fails. The order is marked payment-failed (never paid) and
 * the customer returns to checkout to retry or pick another method.
 */
import { NextResponse } from "next/server";
import { markOrderPaymentFailed } from "../_callback";

function redirectTo(req: Request, path: string): NextResponse {
  return NextResponse.redirect(new URL(path, req.url));
}

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const tranId = String(form.get("tran_id") ?? "");
    if (tranId) await markOrderPaymentFailed(tranId, "Online payment failed (SSLCommerz).");
  } catch {
    // Fall through to the checkout redirect either way.
  }
  return redirectTo(req, "/checkout?payment=failed");
}

export async function GET(req: Request) {
  return redirectTo(req, "/checkout?payment=failed");
}
