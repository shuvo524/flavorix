/**
 * SSLCommerz payment gateway integration.
 *
 * - Sandbox vs live is chosen by SSLCOMMERZ_SANDBOX (default: sandbox).
 * - When SSLCOMMERZ_STORE_ID / SSLCOMMERZ_STORE_PASSWORD are unset,
 *   `isSslcommerzConfigured()` is false and checkout degrades to
 *   Cash on Delivery + bKash/Nagad (the init route returns 503).
 * - Every function returns a typed result object — nothing here throws
 *   an unhandled error to the caller.
 *
 * Docs: https://developer.sslcommerz.com (init API v4 + validation API).
 */

const SANDBOX_INIT_URL = "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";
const LIVE_INIT_URL = "https://securepay.sslcommerz.com/gwprocess/v4/api.php";
const SANDBOX_VALIDATE_URL =
  "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php";
const LIVE_VALIDATE_URL =
  "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php";

function isSandbox(): boolean {
  // Default to sandbox unless explicitly set to "false".
  return process.env.SSLCOMMERZ_SANDBOX !== "false";
}

function baseUrl(): string {
  return (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function isSslcommerzConfigured(): boolean {
  return Boolean(process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWORD);
}

export interface SslInitInput {
  orderNumber: string;
  total: number;
  itemCount: number;
  productName: string;
  customer: {
    name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    postcode?: string;
  };
}

export type SslInitResult =
  | { ok: true; gatewayUrl: string; sessionKey: string }
  | { ok: false; error: string };

export type SslValidationResult =
  | {
      ok: true;
      status: string;
      tranId: string;
      valId: string;
      amount: number;
      currency: string;
      tranDate: string;
    }
  | { ok: false; error: string };

interface SslInitResponse {
  status?: string;
  failedreason?: string;
  sessionkey?: string;
  GatewayPageURL?: string;
}

interface SslValidationResponse {
  status?: string;
  tran_id?: string;
  val_id?: string;
  amount?: string;
  currency?: string;
  tran_date?: string;
}

/** Start a payment session; returns the hosted gateway URL to redirect to. */
export async function initPayment(input: SslInitInput): Promise<SslInitResult> {
  if (!isSslcommerzConfigured()) {
    return { ok: false, error: "SSLCommerz is not configured (store id / password missing)." };
  }
  const storeId = process.env.SSLCOMMERZ_STORE_ID as string;
  const storePasswd = process.env.SSLCOMMERZ_STORE_PASSWORD as string;
  const origin = baseUrl();

  const params = new URLSearchParams({
    store_id: storeId,
    store_passwd: storePasswd,
    total_amount: input.total.toFixed(2),
    currency: "BDT",
    tran_id: input.orderNumber,
    success_url: `${origin}/api/payment/sslcommerz/success`,
    fail_url: `${origin}/api/payment/sslcommerz/fail`,
    cancel_url: `${origin}/api/payment/sslcommerz/cancel`,
    ipn_url: `${origin}/api/payment/sslcommerz/ipn`,
    emi_option: "0",
    cus_name: input.customer.name,
    cus_email: input.customer.email,
    cus_add1: input.customer.address,
    cus_city: input.customer.city,
    cus_postcode: input.customer.postcode ?? "",
    cus_country: "Bangladesh",
    cus_phone: input.customer.phone,
    shipping_method: "Courier",
    num_of_item: String(Math.max(1, input.itemCount)),
    product_name: input.productName.slice(0, 200),
    product_category: "Fashion",
    product_profile: "physical-goods",
  });

  let res: Response;
  try {
    res = await fetch(isSandbox() ? SANDBOX_INIT_URL : LIVE_INIT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    return { ok: false, error: "Could not reach the SSLCommerz gateway. Please try again." };
  }

  let data: SslInitResponse;
  try {
    data = (await res.json()) as SslInitResponse;
  } catch {
    return { ok: false, error: "The payment gateway returned an invalid response." };
  }

  if (data.status === "SUCCESS" && data.GatewayPageURL && data.sessionkey) {
    return { ok: true, gatewayUrl: data.GatewayPageURL, sessionKey: data.sessionkey };
  }
  return {
    ok: false,
    error: data.failedreason || "SSLCommerz could not start the payment session.",
  };
}

/**
 * Validate a completed transaction against SSLCommerz's validation
 * server using the val_id from the success/IPN callback. This is the
 * only trustworthy proof of payment — never trust the callback's own
 * `status`/`amount` fields without this check.
 */
export async function validateTransaction(valId: string): Promise<SslValidationResult> {
  if (!isSslcommerzConfigured()) {
    return { ok: false, error: "SSLCommerz is not configured (store id / password missing)." };
  }
  const storeId = process.env.SSLCOMMERZ_STORE_ID as string;
  const storePasswd = process.env.SSLCOMMERZ_STORE_PASSWORD as string;
  const url = new URL(isSandbox() ? SANDBOX_VALIDATE_URL : LIVE_VALIDATE_URL);
  url.searchParams.set("val_id", valId);
  url.searchParams.set("store_id", storeId);
  url.searchParams.set("store_passwd", storePasswd);
  url.searchParams.set("v", "1");
  url.searchParams.set("format", "json");

  let res: Response;
  try {
    res = await fetch(url.toString(), { signal: AbortSignal.timeout(20_000) });
  } catch {
    return { ok: false, error: "Could not reach the SSLCommerz validation server." };
  }

  let data: SslValidationResponse;
  try {
    data = (await res.json()) as SslValidationResponse;
  } catch {
    return { ok: false, error: "The validation server returned an invalid response." };
  }

  if (data.status === "VALID" && data.tran_id && data.val_id) {
    return {
      ok: true,
      status: data.status,
      tranId: data.tran_id,
      valId: data.val_id,
      amount: Number(data.amount ?? 0),
      currency: data.currency ?? "BDT",
      tranDate: data.tran_date ?? "",
    };
  }
  return { ok: false, error: `Transaction validation failed (status: ${data.status ?? "unknown"}).` };
}
