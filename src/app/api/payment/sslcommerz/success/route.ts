/**
 * POST /api/payment/sslcommerz/success — SSLCommerz redirects the
 * customer here after a payment. The transaction is validated against
 * SSLCommerz's validation server before the order is marked paid.
 */
import { NextResponse } from "next/server";
import { handleValidatedCallback } from "../_callback";

function redirectTo(req: Request, path: string): NextResponse {
  return NextResponse.redirect(new URL(path, req.url));
}

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return redirectTo(req, "/checkout?payment=failed");
  }
  const result = await handleValidatedCallback(form);
  if (result.ok && result.orderNumber) {
    return redirectTo(req, `/checkout/success?order=${encodeURIComponent(result.orderNumber)}`);
  }
  return redirectTo(req, "/checkout?payment=failed");
}

// A GET here means someone landed on the callback URL directly.
export async function GET(req: Request) {
  return redirectTo(req, "/checkout");
}
