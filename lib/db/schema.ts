import {
  date,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  index,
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
    // Units of the paid currency per one euro, frozen when the expense is saved.
    rate: numeric("rate", { precision: 20, scale: 8 }).notNull(),
    amountEur: numeric("amount_eur", { precision: 14, scale: 2 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("expenses_user_date_idx").on(t.userId, t.date),
    index("expenses_leg_idx").on(t.legId),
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
  amountTotal: integer("amount_total"),
  currency: text("currency"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Leg = typeof legs.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
