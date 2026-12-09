// Counts paid accounts by price: founder link, full price link and purchases
// made before the link was recorded. Reads only the purchases table.
import pg from "pg";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const names = {
  [process.env.STRIPE_FOUNDER_LINK_ID ?? ""]: "Founder price",
  [process.env.STRIPE_PAYMENT_LINK_ID ?? ""]: "Full price",
};

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  const { rows } = await client.query(`
    select payment_link, currency, count(*)::int as accounts, coalesce(sum(amount_total), 0)::bigint as total,
           min(created_at) as first, max(created_at) as last
    from purchases
    group by payment_link, currency
    order by min(created_at)`);
  if (rows.length === 0) {
    console.log("No purchases yet.");
  } else {
    console.table(
      rows.map((r) => ({
        price: r.payment_link ? names[r.payment_link] ?? r.payment_link : "Before links were recorded",
        accounts: r.accounts,
        paid: `${(Number(r.total) / 100).toFixed(2)} ${(r.currency ?? "").toUpperCase()}`.trim(),
        first: r.first?.toISOString().slice(0, 10),
        last: r.last?.toISOString().slice(0, 10),
      })),
    );
    console.log("Amounts are before Stripe fees and refunds. Refunded accounts are closed and no longer counted.");
  }
} finally {
  await client.end();
}
