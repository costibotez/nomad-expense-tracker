import {
  date,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * One row per person. A self-hosted install signs in with APP_PASSWORD as
 * user 1, which has no email or password of its own. The hosted service gives
 * every buyer their own row.
 */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").unique(),
  // scrypt, see lib/password.ts. Null for the self-hosted owner.
  passwordHash: text("password_hash"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

const owner = () =>
  integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

export const legs = pgTable(
  "legs",
  {
    id: serial("id").primaryKey(),
    userId: owner(),
    country: text("country").notNull(),
    flag: text("flag").notNull().default(""),
    cities: text("cities").notNull().default(""),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    currency: text("currency").notNull(),
  },
  (t) => [index("legs_user_idx").on(t.userId)],
);

/**
 * Credit given back instead of money, such as an airline voucher for a refunded
 * flight. Saving one also writes a refund row in expenses with a negative
 * amount, so every total counts the refund. Bookings paid with it lower its balance.
 */
export const vouchers = pgTable(
  "vouchers",
  {
    id: serial("id").primaryKey(),
    userId: owner(),
    // Who gave it, such as the airline.
    issuer: text("issuer").notNull(),
    currency: text("currency").notNull(),
    // The value of the voucher in its own currency.
    amount: numeric("amount", { precision: 16, scale: 2 }).notNull(),
    // Units of the voucher currency per one unit of the home currency on the day it was issued.
    rate: numeric("rate", { precision: 28, scale: 12 }).notNull(),
    issuedOn: date("issued_on").notNull(),
    expiresOn: date("expires_on"),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("vouchers_user_idx").on(t.userId)],
);

export const expenses = pgTable(
  "expenses",
  {
    id: serial("id").primaryKey(),
    userId: owner(),
    date: date("date").notNull(),
    // Amount in the currency that was actually paid.
    amount: numeric("amount", { precision: 16, scale: 2 }).notNull(),
    currency: text("currency").notNull(),
    category: text("category").notNull(),
    note: text("note").notNull().default(""),
    legId: integer("leg_id").references(() => legs.id, {
      onDelete: "set null",
    }),
    // Units of the paid currency per one unit of the home currency, frozen when the expense is saved.
    // Twelve decimals keep small rates exact, such as euro per Vietnamese dong.
    rate: numeric("rate", { precision: 28, scale: 12 }).notNull(),
    // The amount in the home currency. The column predates the home currency setting
    // and kept its name, so existing databases need no rename.
    amountHome: numeric("amount_eur", { precision: 16, scale: 2 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    // "expense" for money spent, "refund" for the credit row of a voucher, "deposit" for money
    // that is expected back. The amount of a deposit is the part that is not back yet, or was kept.
    kind: text("kind").notNull().default("expense"),
    // On a refund, its voucher. On an expense, the voucher that paid for part or all of it.
    voucherId: integer("voucher_id").references(() => vouchers.id, {
      onDelete: "set null",
    }),
    // How much of the voucher this expense used, in the voucher currency.
    voucherAmount: numeric("voucher_amount", { precision: 16, scale: 2 }),
    // Only on a deposit: what was paid, when it should come back and when it did.
    depositAmount: numeric("deposit_amount", { precision: 16, scale: 2 }),
    depositDueOn: date("deposit_due_on"),
    depositReturnedOn: date("deposit_returned_on"),
    // Set by the phone for an expense logged offline, so a sync that is sent twice adds it once.
    clientId: text("client_id"),
  },
  (t) => [
    index("expenses_user_date_idx").on(t.userId, t.date),
    index("expenses_leg_idx").on(t.legId),
    index("expenses_voucher_idx").on(t.voucherId),
    uniqueIndex("expenses_user_client_idx").on(t.userId, t.clientId),
  ],
);

/** Each row is one read-only link to the totals. Deleting the row switches the link off. */
export const shareLinks = pgTable("share_links", {
  id: serial("id").primaryKey(),
  userId: owner(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** One row per user, keyed by the user id. It is missing until the first run walkthrough saves something. */
export const settings = pgTable("settings", {
  id: integer("id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  // Shown in the greeting on the overview.
  name: text("name").notNull().default(""),
  // Every total is shown in this currency. Changing it converts every stored amount.
  homeCurrency: text("home_currency").notNull().default("EUR"),
  // Set when the walkthrough is finished or skipped.
  setupDoneAt: timestamp("setup_done_at", { withTimezone: true }),
});

/** One-time purchases through Stripe. Each Checkout session opens exactly one account. */
export const purchases = pgTable("purchases", {
  // The Stripe Checkout session id, cs_live_... or cs_test_...
  id: text("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  email: text("email"),
  // In the smallest unit of the currency: 1200 is €12.
  amountTotal: integer("amount_total"),
  currency: text("currency"),
  // The Payment Link it went through, which tells founder and full price buyers apart.
  // Null for purchases made before it was recorded.
  paymentLink: text("payment_link"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Leg = typeof legs.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type Voucher = typeof vouchers.$inferSelect;
