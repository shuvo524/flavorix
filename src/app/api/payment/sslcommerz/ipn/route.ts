/**
 * POST /api/payment/sslcommerz/ipn — server-to-server Instant Payment
 * Notification. SSLCommerz calls this even if the customer closes the
 * browser, so it is the reliable record of payment. Same validation as
 * the success callback; always answers 200 JSON so SSLCommerz does
 * not keep retrying.
 */
import { NextResponse } from "next/server";
import { handleValidatedCallback } from "../_callback";

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ received: false, error: "Invalid form data." }, { status: 200 });
  }
  const result = await handleValidatedCallback(form);
  return NextResponse.json(
    { received: true, ok: result.ok, orderNumber: result.orderNumber, error: result.error },
    { status: 200 },
  );
}
