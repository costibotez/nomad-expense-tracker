import { afterEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import {
  CHECKOUT_ID_PATTERN,
  checkoutSessionsForPayment,
  fetchPaidCheckout,
  fetchPaymentLink,
  isPaidCheckout,
  PurchaseError,
  sameStripeMode,
  verifyStripeSignature,
} from "./stripe";

const paid = {
  id: "cs_test_a1B2c3D4e5F6g7H8",
  mode: "payment",
  status: "complete",
  payment_status: "paid",
  payment_link: "plink_123",
  amount_total: 900,
  currency: "eur",
  customer_details: { email: "traveller@example.com" },
};

describe("isPaidCheckout", () => {
  it("accepts a completed and paid one-time payment", () => {
    expect(isPaidCheckout(paid, [])).toBe(true);
    expect(isPaidCheckout(paid, ["plink_123"])).toBe(true);
  });
  it("refuses anything that is not a paid one-time payment", () => {
    expect(isPaidCheckout({ ...paid, mode: "subscription" }, [])).toBe(false);
    expect(isPaidCheckout({ ...paid, status: "open" }, [])).toBe(false);
    expect(isPaidCheckout({ ...paid, payment_status: "unpaid" }, [])).toBe(false);
  });
  it("accepts the full price and the founder Payment Links alike", () => {
    expect(isPaidCheckout({ ...paid, payment_link: "plink_founder" }, ["plink_123", "plink_founder"])).toBe(true);
  });
  it("refuses a purchase through another Payment Link", () => {
    expect(isPaidCheckout({ ...paid, payment_link: "plink_other" }, ["plink_123"])).toBe(false);
  });
});

describe("sameStripeMode", () => {
  it("pairs test keys with test sessions and live keys with live ones", () => {
    expect(sameStripeMode("sk_test_x", "cs_test_y")).toBe(true);
    expect(sameStripeMode("rk_test_x", "cs_test_y")).toBe(true);
    expect(sameStripeMode("sk_live_x", "cs_live_y")).toBe(true);
    expect(sameStripeMode("sk_live_x", "cs_test_y")).toBe(false);
    expect(sameStripeMode("sk_test_x", "cs_live_y")).toBe(false);
  });
});

describe("fetchPaidCheckout", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("refuses ids that are not Checkout sessions without asking Stripe", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(CHECKOUT_ID_PATTERN.test("../../v1/customers")).toBe(false);
    expect(await fetchPaidCheckout("../../v1/customers")).toBeNull();
    expect(await fetchPaidCheckout("cs_live_a1B2c3D4e5F6g7H8")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns the session when Stripe says it is paid", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
    vi.stubEnv("STRIPE_PAYMENT_LINK_ID", "plink_123");
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(paid)));
    expect((await fetchPaidCheckout(paid.id))?.customer_details?.email).toBe("traveller@example.com");
  });

  it("accepts a purchase through the founder Payment Link", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
    vi.stubEnv("STRIPE_PAYMENT_LINK_ID", "plink_full");
    vi.stubEnv("STRIPE_FOUNDER_LINK_ID", "plink_123");
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(paid)));
    expect(await fetchPaidCheckout(paid.id)).not.toBeNull();
    vi.stubEnv("STRIPE_FOUNDER_LINK_ID", "plink_other");
    expect(await fetchPaidCheckout(paid.id)).toBeNull();
  });

  it("returns null for an unknown session and throws when Stripe cannot be asked", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
    expect(await fetchPaidCheckout(paid.id)).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
    await expect(fetchPaidCheckout(paid.id)).rejects.toBeInstanceOf(PurchaseError);
  });

  it("throws when purchases are not configured", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "");
    await expect(fetchPaidCheckout(paid.id)).rejects.toBeInstanceOf(PurchaseError);
  });
});

describe("verifyStripeSignature", () => {
  const secret = "whsec_test";
  const body = '{"type":"charge.refunded"}';
  const now = 1_800_000_000_000;
  const t = String(now / 1000);
  const sign = (payload: string, key = secret) => createHmac("sha256", key).update(`${t}.${payload}`).digest("hex");

  it("accepts a fresh signature over the exact body", async () => {
    expect(await verifyStripeSignature(body, `t=${t},v1=${sign(body)}`, secret, now)).toBe(true);
    expect(await verifyStripeSignature(body, `t=${t},v1=00ff,v1=${sign(body)}`, secret, now)).toBe(true);
  });

  it("refuses a missing, altered, foreign or stale signature", async () => {
    expect(await verifyStripeSignature(body, null, secret, now)).toBe(false);
    expect(await verifyStripeSignature(body, "garbage", secret, now)).toBe(false);
    expect(await verifyStripeSignature(`${body} `, `t=${t},v1=${sign(body)}`, secret, now)).toBe(false);
    expect(await verifyStripeSignature(body, `t=${t},v1=${sign(body, "whsec_other")}`, secret, now)).toBe(false);
    expect(await verifyStripeSignature(body, `t=${t},v1=${sign(body)}`, secret, now + 301_000)).toBe(false);
  });
});

describe("fetchPaymentLink", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("reads whether the link is open and how many it has sold", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ active: true, restrictions: { completed_sessions: { count: 37, limit: 100 } } })),
    );
    expect(await fetchPaymentLink("plink_founder1")).toEqual({ active: true, sold: 37, limit: 100 });
  });

  it("gives null when Stripe cannot be asked and never sends a strange id", async () => {
    const fetchMock = vi.fn(async () => new Response("down", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchPaymentLink("plink_founder1")).toBeNull(); // no secret key
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
    expect(await fetchPaymentLink("plink_founder1")).toBeNull();
    expect(await fetchPaymentLink("../v1/customers")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("checkoutSessionsForPayment", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("lists the sessions of a payment, or null when Stripe cannot be asked", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ data: [{ id: "cs_test_one" }] })));
    expect(await checkoutSessionsForPayment("pi_abcdef123")).toEqual(["cs_test_one"]);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("down", { status: 500 })));
    expect(await checkoutSessionsForPayment("pi_abcdef123")).toBeNull();
    expect(await checkoutSessionsForPayment("nope")).toEqual([]);
  });
});
