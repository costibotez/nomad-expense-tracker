import "server-only";

import { paymentLinkIds } from "./billing";

/**
 * One-time purchase through a Stripe Payment Link, the same way the Macros app
 * does it. The buyer pays on Stripe, Stripe sends them back to
 * /app/signup?checkout={CHECKOUT_SESSION_ID}, and the server confirms that
 * session with Stripe before it lets them create an account. The secret key
 * stays on the server.
 */

/** The parts of a Stripe Checkout session the signup reads. */
export interface CheckoutSession {
  id: string;
  mode?: string | null;
  status?: string | null;
  payment_status?: string | null;
  payment_link?: string | null;
  amount_total?: number | null;
  currency?: string | null;
  customer_details?: { email?: string | null } | null;
}

export const CHECKOUT_ID_PATTERN = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;

/** True for a completed and paid one-time payment, from one of the expected Payment Links when any are set. */
export function isPaidCheckout(session: CheckoutSession, expectedPaymentLinks: string[]) {
  if (session.mode !== "payment") return false;
  if (session.status !== "complete" || session.payment_status !== "paid") return false;
  // Another product sold from the same Stripe account does not open an account here.
  if (expectedPaymentLinks.length > 0 && !expectedPaymentLinks.includes(session.payment_link ?? "")) return false;
  return true;
}

/** A test key only accepts test sessions, and a live key only live ones. */
export function sameStripeMode(secretKey: string, sessionId: string) {
  const keyIsTest = secretKey.startsWith("sk_test_") || secretKey.startsWith("rk_test_");
  return keyIsTest === sessionId.startsWith("cs_test_");
}

export class PurchaseError extends Error {}

const STRIPE_API = process.env.STRIPE_API_BASE || "https://api.stripe.com";

/** The session when it is a valid paid purchase, null when it is not, and an error when Stripe cannot be asked. */
export async function fetchPaidCheckout(sessionId: string): Promise<CheckoutSession | null> {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new PurchaseError("Purchases are not set up on this server.");
  if (!CHECKOUT_ID_PATTERN.test(sessionId) || !sameStripeMode(secret, sessionId)) return null;

  let res: Response;
  try {
    res = await fetch(`${STRIPE_API}/v1/checkout/sessions/${sessionId}`, {
      headers: { authorization: `Bearer ${secret}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new PurchaseError("We could not confirm the payment. Try again in a moment.");
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new PurchaseError("We could not confirm the payment. Try again in a moment.");
  const session = (await res.json()) as CheckoutSession;
  return isPaidCheckout(session, paymentLinkIds()) ? session : null;
}

/** A GET to the Stripe API with the server's key. Null when Stripe cannot be asked or says no. */
async function stripeGet<T>(path: string): Promise<T | null> {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) return null;
  try {
    const res = await fetch(`${STRIPE_API}${path}`, {
      headers: { authorization: `Bearer ${secret}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export type PaymentLinkState = { active: boolean; sold: number | null; limit: number | null };

/**
 * Whether a Payment Link still takes payments, and how many it has taken when
 * it has a limit. Stripe switches a link off by itself once its limit is reached.
 */
export async function fetchPaymentLink(id: string): Promise<PaymentLinkState | null> {
  if (!/^plink_[A-Za-z0-9]{6,200}$/.test(id)) return null;
  const link = await stripeGet<{
    active?: boolean;
    restrictions?: { completed_sessions?: { count?: number; limit?: number } | null } | null;
  }>(`/v1/payment_links/${id}`);
  if (!link || typeof link.active !== "boolean") return null;
  const sessions = link.restrictions?.completed_sessions;
  return {
    active: link.active,
    sold: typeof sessions?.count === "number" ? sessions.count : null,
    limit: typeof sessions?.limit === "number" ? sessions.limit : null,
  };
}

/** The Checkout sessions that a payment went through, to find the account a refund belongs to. */
export async function checkoutSessionsForPayment(paymentIntent: string): Promise<string[] | null> {
  if (!/^pi_[A-Za-z0-9]{6,200}$/.test(paymentIntent)) return [];
  const list = await stripeGet<{ data?: { id: string }[] }>(
    `/v1/checkout/sessions?payment_intent=${encodeURIComponent(paymentIntent)}&limit=10`,
  );
  return list?.data ? list.data.map((s) => s.id) : null;
}

/**
 * Checks the Stripe-Signature header of a webhook: an HMAC of the timestamp and
 * the raw body with the endpoint's signing secret, no older than five minutes.
 */
export async function verifyStripeSignature(body: string, header: string | null, secret: string, now = Date.now()) {
  if (!header) return false;
  const parts = header.split(",").map((p) => p.trim().split("="));
  const timestamp = parts.find(([k]) => k === "t")?.[1];
  const signatures = parts.filter(([k]) => k === "v1").map(([, v]) => v ?? "");
  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) return false;
  if (Math.abs(now / 1000 - Number(timestamp)) > 300) return false;

  const { createHmac, timingSafeEqual } = await import("node:crypto");
  const expected = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest();
  return signatures.some((sig) => {
    if (!/^[0-9a-f]+$/.test(sig)) return false;
    const given = Buffer.from(sig, "hex");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
