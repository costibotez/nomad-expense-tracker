"use server";

import { routes } from "@/lib/routes";
import { randomBytes } from "node:crypto";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCOUNTS, isCorrectPassword, OWNER_ID, SESSION_COOKIE, sessionToken } from "@/lib/auth";
import { SIGNUP_CODE } from "@/lib/billing";
import { CATEGORY_IDS } from "@/lib/constants";
import { db } from "@/lib/db";
import { expenses, legs, purchases, settings, shareLinks, users } from "@/lib/db/schema";
import { isIsoDate } from "@/lib/format";
import { DUMMY_HASH, hashPassword, verifyPassword } from "@/lib/password";
import { countryByCode, isCurrencyCode } from "@/lib/places";
import { userTag } from "@/lib/queries";
import { fetchRate } from "@/lib/rates";
import sampleTrip from "@/lib/sample-trip.json";
import { requireUser, startSession } from "@/lib/session";
import { fetchPaidCheckout, PurchaseError } from "@/lib/stripe";

/** An error to show, and the email to put back in the form, which React clears after every submit. */
export type FormState = { error?: string; email?: string } | undefined;

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/** Accepts both 12.50 and 12,50 and ignores spaces used as thousands separators. */
function parseNumber(raw: string) {
  const cleaned = raw.replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return NaN;
  return Number(cleaned);
}

const slowDown = () => new Promise((resolve) => setTimeout(resolve, 800));

/** A new account, or a fresh install, starts with the walkthrough. */
async function enterApp(userId: number): Promise<never> {
  await startSession(userId);
  const [row] = await db.select({ done: settings.setupDoneAt }).from(settings).where(eq(settings.id, userId));
  redirect(row?.done ? routes.app : routes.setup);
}

const normalEmail = (raw: string) => raw.trim().toLowerCase();
const looksLikeEmail = (email: string) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!ACCOUNTS) {
    if (!sessionToken(OWNER_ID)) {
      return { error: "No password is configured. Set APP_PASSWORD in the project settings." };
    }
    if (!isCorrectPassword(text(formData, "password"))) {
      await slowDown();
      return { error: "Wrong password." };
    }
    return enterApp(OWNER_ID);
  }

  if (!sessionToken(OWNER_ID)) return { error: "Signing in is not configured. Set SESSION_SECRET." };
  const email = normalEmail(text(formData, "email"));
  const password = String(formData.get("password") ?? "");
  const [user] = looksLikeEmail(email)
    ? await db.select({ id: users.id, hash: users.passwordHash }).from(users).where(eq(users.email, email))
    : [];
  // An unknown email takes as long as a wrong password, so neither gives the other away.
  const ok = await verifyPassword(password, user?.hash ?? DUMMY_HASH);
  if (!user || !ok) {
    await slowDown();
    return { error: "That email and password do not match an account.", email };
  }
  return enterApp(user.id);
}

/**
 * Opens an account on the hosted service. Two ways in: a purchase that Stripe
 * confirms as paid, or the server's SIGNUP_CODE for people the owner invites.
 * Each purchase opens exactly one account.
 */
export async function createAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!ACCOUNTS) redirect(routes.login);
  const email = normalEmail(text(formData, "email"));
  if (!sessionToken(OWNER_ID)) return { error: "Signing in is not configured. Set SESSION_SECRET.", email };

  const password = String(formData.get("password") ?? "");
  const checkoutId = text(formData, "checkout");
  const code = text(formData, "code");

  if (!looksLikeEmail(email)) return { error: "Enter a valid email address.", email };
  if (password.length < 10) return { error: "Choose a password of at least 10 characters.", email };
  if (password.length > 200) return { error: "That password is too long.", email };

  let purchase: { id: string; email: string | null; amountTotal: number | null; currency: string | null } | null = null;
  if (checkoutId) {
    let session;
    try {
      session = await fetchPaidCheckout(checkoutId);
    } catch (error) {
      if (error instanceof PurchaseError) return { error: error.message, email };
      throw error;
    }
    if (!session) return { error: "We could not find a valid payment for this account.", email };
    purchase = {
      id: session.id,
      email: session.customer_details?.email?.toLowerCase() ?? null,
      amountTotal: session.amount_total ?? null,
      currency: session.currency ?? null,
    };
  } else if (!SIGNUP_CODE || code.length === 0 || code !== SIGNUP_CODE) {
    await slowDown();
    return { error: "Creating an account needs a purchase.", email };
  }

  const passwordHash = await hashPassword(password);
  let userId: number;
  try {
    userId = await db.transaction(async (tx) => {
      if (purchase) {
        const [used] = await tx.select({ id: purchases.id }).from(purchases).where(eq(purchases.id, purchase.id));
        if (used) throw new SignupError("used");
      }
      const [taken] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email));
      if (taken) throw new SignupError("taken");
      const [user] = await tx.insert(users).values({ email, passwordHash }).returning({ id: users.id });
      // The purchase id is the primary key, so two tabs racing with one purchase cannot both win.
      if (purchase) await tx.insert(purchases).values({ ...purchase, userId: user.id });
      return user.id;
    });
  } catch (error) {
    if (error instanceof SignupError) {
      return {
        error:
          error.message === "used"
            ? "That purchase already has an account. Sign in with its email and password."
            : "There is already an account with that email. Sign in instead.",
        email,
      };
    }
    // A unique key caught a race the checks above missed.
    if ((error as { code?: string }).code === "23505") {
      return { error: "That purchase or email already has an account. Sign in instead.", email };
    }
    throw error;
  }
  return enterApp(userId);
}

class SignupError extends Error {}

/** Expires the account's cached screens, so the next one shows the change. */
function refresh(userId: number) {
  updateTag(userTag(userId));
  revalidatePath(routes.app, "layout");
}

/** Step one of the walkthrough. An empty name is fine. */
export async function saveSetupName(formData: FormData) {
  const userId = await requireUser();
  const name = text(formData, "name").slice(0, 40);
  await db.insert(settings).values({ id: userId, name }).onConflictDoUpdate({ target: settings.id, set: { name } });
  refresh(userId);
  redirect(`${routes.setup}?step=trip`);
}

/** Fills an empty trip with the sample itinerary, to look around before planning your own. */
export async function loadSampleTrip() {
  const userId = await requireUser();
  const existing = await db.select({ id: legs.id }).from(legs).where(eq(legs.userId, userId)).limit(1);
  if (existing.length === 0) await db.insert(legs).values(sampleTrip.map((leg) => ({ ...leg, userId })));
  refresh(userId);
  redirect(`${routes.setup}?step=done`);
}

/** Ends the walkthrough, whether its steps were filled in or skipped. */
export async function finishSetup() {
  const userId = await requireUser();
  const setupDoneAt = new Date();
  await db
    .insert(settings)
    .values({ id: userId, setupDoneAt })
    .onConflictDoUpdate({ target: settings.id, set: { setupDoneAt } });
  refresh(userId);
  redirect(routes.app);
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect(routes.login);
}

export async function saveExpense(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUser();

  const idRaw = text(formData, "id");
  const id = idRaw ? Number(idRaw) : null;
  const amount = parseNumber(text(formData, "amount"));
  const currency = text(formData, "currency");
  const category = text(formData, "category");
  const date = text(formData, "date");
  const note = text(formData, "note").slice(0, 300);
  const legRaw = text(formData, "legId");
  const rateRaw = text(formData, "rate");

  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter an amount above zero." };
  if (amount >= 1e13) return { error: "That amount is too large." };
  if (!isCurrencyCode(currency)) return { error: "Choose a currency." };
  if (!CATEGORY_IDS.includes(category)) return { error: "Choose a category." };
  if (!isIsoDate(date)) return { error: "Choose a valid date." };
  if (id !== null && !Number.isInteger(id)) return { error: "Unknown expense." };

  let legId: number | null = null;
  if (legRaw) {
    legId = Number(legRaw);
    const [leg] = Number.isInteger(legId)
      ? await db.select({ id: legs.id }).from(legs).where(and(eq(legs.id, legId), eq(legs.userId, userId)))
      : [];
    if (!leg) return { error: "Choose a valid trip leg." };
  }

  let rate: number | null;
  if (currency === "EUR") {
    rate = 1;
  } else if (rateRaw) {
    rate = parseNumber(rateRaw);
    if (!Number.isFinite(rate) || rate <= 0) return { error: "The exchange rate must be above zero." };
  } else {
    rate = await fetchRate(currency, date);
    if (!rate) {
      return {
        error: `Could not look up the ${currency} rate. Type how many ${currency} one euro buys.`,
      };
    }
  }

  const amountEur = Math.round((amount / rate) * 100) / 100;
  if (amountEur >= 1e12) return { error: "That amount is too large." };

  const values = {
    date,
    amount: amount.toFixed(2),
    currency,
    category,
    note,
    legId,
    rate: rate.toFixed(8),
    amountEur: amountEur.toFixed(2),
  };

  let savedId = id;
  if (id === null) {
    const [row] = await db.insert(expenses).values({ ...values, userId }).returning({ id: expenses.id });
    savedId = row.id;
  } else {
    const updated = await db
      .update(expenses)
      .set(values)
      .where(and(eq(expenses.id, id), eq(expenses.userId, userId)))
      .returning({ id: expenses.id });
    if (updated.length === 0) return { error: "This expense no longer exists." };
  }

  refresh(userId);
  redirect(id === null ? `${routes.app}?saved=${savedId}` : routes.expenses);
}

/**
 * Adds a copy of an expense dated today: same amount, currency, category and
 * note. The trip leg and the exchange rate follow the new date.
 */
export async function repeatExpense(formData: FormData) {
  const userId = await requireUser();
  const id = Number(text(formData, "id"));
  const dateRaw = text(formData, "date");
  const date = isIsoDate(dateRaw) ? dateRaw : new Date().toISOString().slice(0, 10);

  const [source] = Number.isInteger(id)
    ? await db.select().from(expenses).where(and(eq(expenses.id, id), eq(expenses.userId, userId)))
    : [];
  if (!source) redirect(routes.app);

  const [leg] = await db
    .select({ id: legs.id })
    .from(legs)
    .where(and(eq(legs.userId, userId), lte(legs.startDate, date), gte(legs.endDate, date)))
    .orderBy(asc(legs.startDate), asc(legs.id))
    .limit(1);

  // Without a rate for the new day the rate of the original expense is close
  // enough, and it can be corrected by editing the copy.
  const amount = Number(source.amount);
  const rate =
    source.currency === "EUR" || source.date === date
      ? Number(source.rate)
      : ((await fetchRate(source.currency, date)) ?? Number(source.rate));

  const [row] = await db
    .insert(expenses)
    .values({
      userId,
      date,
      amount: source.amount,
      currency: source.currency,
      category: source.category,
      note: source.note,
      legId: leg?.id ?? null,
      rate: rate.toFixed(8),
      amountEur: (Math.round((amount / rate) * 100) / 100).toFixed(2),
    })
    .returning({ id: expenses.id });

  refresh(userId);
  redirect(`${routes.app}?saved=${row.id}&repeated=1`);
}

export async function deleteExpense(formData: FormData) {
  const userId = await requireUser();
  const id = Number(text(formData, "id"));
  if (Number.isInteger(id)) {
    await db.delete(expenses).where(and(eq(expenses.id, id), eq(expenses.userId, userId)));
  }
  refresh(userId);
  // Undoing a repeat on the Add screen stays on the Add screen.
  if (text(formData, "back") === "add") redirect(routes.app);
  // A delete from the list keeps the filters that were in use.
  const query = new URLSearchParams();
  for (const key of ["category", "country"]) {
    const value = text(formData, key);
    if (value) query.set(key, value);
  }
  redirect(query.size > 0 ? `${routes.expenses}?${query}` : routes.expenses);
}

function readLeg(formData: FormData) {
  const country = countryByCode(text(formData, "country"));
  const cities = text(formData, "cities").slice(0, 200);
  const startDate = text(formData, "startDate");
  const endDate = text(formData, "endDate");
  const currency = text(formData, "currency");

  if (!country) return { error: "Choose a country." } as const;
  if (!isIsoDate(startDate) || !isIsoDate(endDate)) return { error: "Choose valid dates." } as const;
  if (endDate < startDate) return { error: "The end date is before the start date." } as const;
  if (!isCurrencyCode(currency)) return { error: "Choose a currency." } as const;

  return {
    values: { country: country.name, flag: country.flag, cities, startDate, endDate, currency },
  } as const;
}

export async function saveLeg(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUser();
  const idRaw = text(formData, "id");
  const leg = readLeg(formData);
  if ("error" in leg) return { error: leg.error };

  if (idRaw) {
    const id = Number(idRaw);
    if (!Number.isInteger(id)) return { error: "Unknown trip leg." };
    const updated = await db
      .update(legs)
      .set(leg.values)
      .where(and(eq(legs.id, id), eq(legs.userId, userId)))
      .returning({ id: legs.id });
    if (updated.length === 0) return { error: "This leg no longer exists." };
  } else {
    await db.insert(legs).values({ ...leg.values, userId });
  }
  refresh(userId);
  // The walkthrough carries on to its last step.
  redirect(text(formData, "from") === "setup" ? `${routes.setup}?step=done` : routes.trip);
}

const toDay = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
const fromDay = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);

/**
 * Puts the legs in a new order, given as every leg id from first to last.
 * The list is ordered by date, so the dates move with the legs: every leg
 * keeps its number of days, the trip starts on the same day and the breaks
 * between legs stay where they were. Expenses stay with their leg.
 */
export async function reorderLegs(ids: number[]) {
  const userId = await requireUser();
  if (!Array.isArray(ids) || !ids.every((id) => Number.isInteger(id))) return;

  await db.transaction(async (tx) => {
    const current = await tx
      .select()
      .from(legs)
      .where(eq(legs.userId, userId))
      .orderBy(asc(legs.startDate), asc(legs.id));
    const byId = new Map(current.map((leg) => [leg.id, leg]));
    // A list that changed in the meantime is left alone and shown again as it is.
    if (ids.length !== current.length || new Set(ids).size !== ids.length || !ids.every((id) => byId.has(id))) return;
    if (ids.every((id, i) => id === current[i].id)) return;

    let start = toDay(current[0].startDate);
    for (let i = 0; i < ids.length; i++) {
      const leg = byId.get(ids[i])!;
      const end = start + toDay(leg.endDate) - toDay(leg.startDate);
      const startDate = fromDay(start);
      const endDate = fromDay(end);
      if (startDate !== leg.startDate || endDate !== leg.endDate) {
        await tx
          .update(legs)
          .set({ startDate, endDate })
          .where(and(eq(legs.id, leg.id), eq(legs.userId, userId)));
      }
      if (i + 1 < ids.length) {
        // The break after this place in the list, in days. Legs that overlap give a negative one.
        const gap = toDay(current[i + 1].startDate) - toDay(current[i].endDate);
        // A later leg always starts later, or the order by date would not hold.
        start = Math.max(start + 1, end + gap);
      }
    }
  });
  refresh(userId);
}

/** Expenses of a deleted leg stay, as "not tied to a leg". */
export async function deleteLeg(formData: FormData) {
  const userId = await requireUser();
  const id = Number(text(formData, "id"));
  if (Number.isInteger(id)) {
    await db.delete(legs).where(and(eq(legs.id, id), eq(legs.userId, userId)));
  }
  refresh(userId);
  redirect(routes.trip);
}

export async function createShareLink() {
  const userId = await requireUser();
  // 192 random bits, so a link cannot be guessed.
  await db.insert(shareLinks).values({ userId, token: randomBytes(24).toString("base64url") });
  refresh(userId);
}

export async function revokeShareLink(formData: FormData) {
  const userId = await requireUser();
  const id = Number(text(formData, "id"));
  if (Number.isInteger(id)) {
    await db.delete(shareLinks).where(and(eq(shareLinks.id, id), eq(shareLinks.userId, userId)));
  }
  refresh(userId);
}
