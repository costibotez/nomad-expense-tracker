import "server-only";

import { inArray } from "drizzle-orm";
import { db } from "./db";
import { purchases, users } from "./db/schema";
import { checkoutSessionsForPayment } from "./stripe";

type Charge = { payment_intent?: unknown; refunded?: unknown; amount?: unknown; amount_refunded?: unknown };

/** A charge refunded in full. A partial refund keeps the account open. */
export function isFullRefund(charge: Charge) {
  if (charge.refunded === true) return true;
  return typeof charge.amount === "number" && typeof charge.amount_refunded === "number" && charge.amount > 0 && charge.amount_refunded >= charge.amount;
}

/**
 * Closes the accounts a fully refunded charge paid for, as the refund policy
 * promises. Deleting the user removes the purchase and every trip, expense and
 * voucher with it. Returns how many accounts were closed, or null when Stripe
 * could not say which Checkout sessions the payment went through.
 */
export async function closeRefundedAccounts(charge: Charge): Promise<number | null> {
  if (!isFullRefund(charge) || typeof charge.payment_intent !== "string") return 0;
  const sessions = await checkoutSessionsForPayment(charge.payment_intent);
  if (sessions === null) return null;
  if (sessions.length === 0) return 0;
  const owners = await db.select({ userId: purchases.userId }).from(purchases).where(inArray(purchases.id, sessions));
  if (owners.length === 0) return 0;
  const closed = await db
    .delete(users)
    .where(inArray(users.id, owners.map((o) => o.userId)))
    .returning({ id: users.id });
  return closed.length;
}
