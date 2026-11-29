/**
 * POST /api/payment/sslcommerz/cancel — SSLCommerz redirects here when
 * the customer cancels at the gateway. The order stays unpaid so they
 * can retry with another payment method.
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
    if (tranId) await markOrderPaymentFailed(tranId, "Online payment cancelled by the customer.");
  } catch {
    // Fall through to the checkout redirect either way.
  }
  return redirectTo(req, "/checkout?payment=cancelled");
}

export async function GET(req: Request) {
  return redirectTo(req, "/checkout?payment=cancelled");
}
