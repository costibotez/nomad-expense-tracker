import "server-only";

import { count } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { BUY_URL, FOUNDER_PRICE, FOUNDER_SPOTS, FOUNDER_URL, FULL_PRICE } from "./billing";
import { db } from "./db";
import { purchases } from "./db/schema";

/** Expired by every purchase, so the number of founder spots left stays true. */
export const OFFER_TAG = "offer";

export type Offer = {
  /** What a new account costs right now. */
  price: string;
  /** The full price, set only while the founder price applies, to show crossed out. */
  was: string | null;
  /** Where to pay, or null when this server does not sell accounts. */
  buyUrl: string | null;
  /** Founder spots, set only while the founder price applies. */
  spots: { total: number; left: number } | null;
};

/**
 * The price a visitor sees. Every paid purchase so far takes a founder spot,
 * in the order people bought. Read for minutes from the cache and expired by
 * each purchase.
 */
export async function getOffer(): Promise<Offer> {
  "use cache";
  cacheTag(OFFER_TAG);
  cacheLife("minutes");

  const full: Offer = { price: FULL_PRICE, was: null, buyUrl: BUY_URL, spots: null };
  if (!FOUNDER_URL || FOUNDER_SPOTS === 0) return full;

  let sold: number;
  try {
    const [row] = await db.select({ n: count() }).from(purchases);
    sold = row?.n ?? 0;
  } catch {
    // Without the count, nobody is promised a spot that may be gone.
    return full;
  }
  const left = FOUNDER_SPOTS - sold;
  if (left <= 0) return full;
  return { price: FOUNDER_PRICE, was: FULL_PRICE, buyUrl: FOUNDER_URL, spots: { total: FOUNDER_SPOTS, left } };
}
