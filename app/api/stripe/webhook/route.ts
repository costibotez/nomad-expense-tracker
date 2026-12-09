import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { ACCOUNTS } from "@/lib/auth";
import { OFFER_TAG } from "@/lib/offer";
import { closeRefundedAccounts } from "@/lib/refunds";
import { verifyStripeSignature } from "@/lib/stripe";

/**
 * Stripe calls this when a charge is refunded. Only requests signed with
 * STRIPE_WEBHOOK_SECRET are read, and without that secret the endpoint does
 * not exist.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!ACCOUNTS || !secret) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.text();
  if (!(await verifyStripeSignature(body, request.headers.get("stripe-signature"), secret))) {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  let event: { type?: unknown; data?: { object?: Record<string, unknown> } };
  try {
    event = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  if (event.type === "charge.refunded" && event.data?.object) {
    const closed = await closeRefundedAccounts(event.data.object);
    // Stripe retries a failed delivery, which is what is wanted when Stripe itself could not be asked.
    if (closed === null) return NextResponse.json({ error: "Try again" }, { status: 503 });
    if (closed > 0) revalidateTag(OFFER_TAG, { expire: 0 });
    return NextResponse.json({ received: true, closed });
  }
  return NextResponse.json({ received: true });
}
