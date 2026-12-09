import { ACCOUNTS } from "./auth";

/**
 * The price shown on the site. Stripe charges what the Payment Link says, so
 * change both together. PRICE_LABEL overrides it without a code change.
 */
export const PRICE = process.env.PRICE_LABEL || "€9";

/** The Stripe Payment Link, when this deployment sells accounts. */
export const BUY_URL =
  ACCOUNTS && process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PAYMENT_LINK_URL
    ? process.env.STRIPE_PAYMENT_LINK_URL
    : null;

/** Optional code that opens a free account, for people you invite. */
export const SIGNUP_CODE = ACCOUNTS ? process.env.SIGNUP_CODE || null : null;
