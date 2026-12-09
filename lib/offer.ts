import "server-only";

import { count, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { BUY_URL, FOUNDER_PRICE, FOUNDER_SPOTS, FOUNDER_URL, FULL_PRICE } from "./billing";
import { db } from "./db";
import { purchases } from "./db/schema";
import { fetchPaymentLink } from "./stripe";

/** Expired by every purchase and refund, so the number of founder spots left stays true. */
export const OFFER_TAG = "offer";

export type Offer = {
  /** What a new account costs right now. */
  price: string;
  /** The price after the founder spots, set only while the founder price applies. */
  fullPrice: string | null;
  /** Where to pay, or null when this server does not sell accounts. */
  buyUrl: string | null;
  /** Founder spots, set only while the founder price applies. */
  spots: { total: number; left: number } | null;
};

/**
 * The price a visitor sees. Stripe is asked first: once the founder Payment
 * Link is switched off, by hand or by reaching its payment limit, the full
 * price applies, and its own count of payments gives the spots left. When
 * Stripe cannot be asked, the purchases through the founder link are counted
 * here instead. Read for minutes from the cache and expired by each purchase.
 */
export async function getOffer(): Promise<Offer> {
  "use cache";
  cacheTag(OFFER_TAG);
  cacheLife("minutes");

  const full: Offer = { price: FULL_PRICE, fullPrice: null, buyUrl: BUY_URL, spots: null };
  if (!FOUNDER_URL || FOUNDER_SPOTS === 0) return full;

  const founderId = process.env.STRIPE_FOUNDER_LINK_ID || null;
  let total = FOUNDER_SPOTS;
  let sold: number | null = null;

  if (founderId) {
    const link = await fetchPaymentLink(founderId);
    if (link && !link.active) return full;
    if (link?.limit) total = link.limit;
    if (link?.sold !== null && link?.sold !== undefined) sold = link.sold;
  }

  if (sold === null) {
    try {
      // With the founder link known, earlier purchases at another price take no spot.
      const [row] = await db
        .select({ n: count() })
        .from(purchases)
        .where(founderId ? eq(purchases.paymentLink, founderId) : undefined);
      sold = row?.n ?? 0;
    } catch {
      // Without a count, nobody is promised a spot that may be gone.
      return full;
    }
  }

  const left = total - sold;
  if (left <= 0) return full;
  return { price: FOUNDER_PRICE, fullPrice: FULL_PRICE, buyUrl: FOUNDER_URL, spots: { total, left } };
}
