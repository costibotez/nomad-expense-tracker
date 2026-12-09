import { ACCOUNTS } from "./auth";

/*
 * Pricing for the hosted service: one payment, no subscription.
 *
 * The first FOUNDER_SPOTS accounts pay the founder price through their own
 * Payment Link. After that the site switches to the full price. Stripe charges
 * what each Payment Link says, so keep the labels in step with the links.
 */

/** The full price, which applies once the founder spots are gone. */
export const FULL_PRICE = process.env.PRICE_LABEL || "€19";

/** The price for the first accounts. */
export const FOUNDER_PRICE = process.env.FOUNDER_PRICE_LABEL || "€12";

/** How many accounts get the founder price. */
export const FOUNDER_SPOTS = Math.max(0, Math.floor(Number(process.env.FOUNDER_SPOTS ?? 100)) || 0);

const selling = ACCOUNTS && Boolean(process.env.STRIPE_SECRET_KEY);

/** The Stripe Payment Link at the full price, when this deployment sells accounts. */
export const BUY_URL = selling ? process.env.STRIPE_PAYMENT_LINK_URL || null : null;

/** The Stripe Payment Link at the founder price. Without it there is no founder offer. */
export const FOUNDER_URL = selling ? process.env.STRIPE_FOUNDER_LINK_URL || null : null;

/** The Payment Links whose purchases open an account. Empty accepts any link on the Stripe account. */
export function paymentLinkIds() {
  return [process.env.STRIPE_PAYMENT_LINK_ID, process.env.STRIPE_FOUNDER_LINK_ID].filter((id): id is string => Boolean(id));
}

/**
 * Lines under the price that are only true once they are switched on in Stripe:
 * Adaptive Pricing shows each buyer the price in their own currency, and Stripe
 * Tax with tax-inclusive prices keeps the shown price as the final price.
 */
export const PRICE_NOTES = [
  process.env.CHECKOUT_LOCAL_CURRENCY === "1" ? "Shown in your own currency at checkout" : null,
  process.env.PRICES_INCLUDE_TAX === "1" ? "Any sales tax included" : null,
].filter((note): note is string => note !== null);

/** Optional code that opens a free account, for people you invite. */
export const SIGNUP_CODE = ACCOUNTS ? process.env.SIGNUP_CODE || null : null;
