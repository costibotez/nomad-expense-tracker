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
