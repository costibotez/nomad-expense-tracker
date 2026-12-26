import { routes } from "@/lib/routes";
import { Download } from "lucide-react";
import { ExpenseFilters } from "@/components/expense-filters";
import { ExpenseRow } from "@/components/expense-row";
import { SwipeToDelete } from "@/components/swipe-to-delete";
import { columns, Hero } from "@/components/ui";
import { CATEGORIES, CATEGORY_IDS, categoryOf } from "@/lib/constants";
import { formatDay, formatMoney } from "@/lib/format";
import { Roll } from "@/components/motion";
import { getExpenses, getHome, getLegs, NO_LEG } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export default async function ExpensesPage({ searchParams }: PageProps<"/app/expenses">) {
  const params = await searchParams;
  const category = typeof params.category === "string" ? params.category : "";
  const country = typeof params.country === "string" ? params.country : "";

  const userId = await requireUser();
  const [rows, allLegs, home] = await Promise.all([
    getExpenses(userId, category, country),
    getLegs(userId),
    getHome(userId),
  ]);
  const countries = [...new Set(allLegs.map((l) => l.country))];

  const days: { date: string; total: number; rows: typeof rows }[] = [];
  for (const row of rows) {
    let day = days[days.length - 1];
    if (!day || day.date !== row.date) {
      day = { date: row.date, total: 0, rows: [] };
      days.push(day);
    }
    day.rows.push(row);
    day.total += Number(row.amountHome);
  }
  const total = rows.reduce((sum, r) => sum + Number(r.amountHome), 0);
  // Voucher refunds and deposits change the total but are not expenses of their own.
  const expenseCount = rows.filter((r) => r.kind === "expense").length;
  const refundCount = rows.filter((r) => r.kind === "refund").length;
  const depositCount = rows.length - expenseCount - refundCount;
  const filtered = CATEGORY_IDS.includes(category) || country !== "";

  return (
    <div className={columns.page}>
      <div className={columns.side}>
        <Hero
          title="Expenses"
          action={
            <a
              href={routes.export}
              download
              aria-label="Export spreadsheet"
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-hero-field text-hero-ink"
            >
              <Download size={20} aria-hidden />
            </a>
          }
        >
          <p className="mt-6 text-xs text-hero-muted">{filtered ? "Matching these filters" : "All expenses"}</p>
          <p className="tabular text-[40px] leading-tight font-semibold tracking-tight">
            <Roll value={formatMoney(total, home)} />
          </p>
          <p className="tabular text-sm text-hero-muted">
            {expenseCount} {expenseCount === 1 ? "expense" : "expenses"}
            {refundCount > 0 && ` · ${refundCount} voucher ${refundCount === 1 ? "refund" : "refunds"}`}
            {depositCount > 0 && ` · ${depositCount} ${depositCount === 1 ? "deposit" : "deposits"}`}
          </p>
        </Hero>

        <ExpenseFilters
          category={category}
          country={country}
          categories={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
          countries={countries.map((c) => ({ value: c, label: c }))}
          noLegValue={NO_LEG}
        />

        {days.length > 0 && (
          <p className="-mb-2 px-1 text-xs text-muted">Swipe an expense to the left to delete it.</p>
        )}
      </div>

      <div className={columns.main}>
        {days.length === 0 && (
          <p className="card px-4 py-8 text-center text-muted">
            {filtered ? "Nothing matches these filters." : "No expenses yet. Add your first one."}
          </p>
        )}

        {days.map((day) => (
          <section key={day.date} aria-label={formatDay(day.date)} className="reveal">
            <h2 className="tabular mb-2 flex justify-between px-1 text-sm font-medium text-muted">
              <span>{formatDay(day.date)}</span>
              <span>{formatMoney(day.total, home)}</span>
            </h2>
            <ul className="card divide-y divide-line overflow-hidden">
              {day.rows.map((e) => (
                <li key={e.id}>
                  <SwipeToDelete
                    id={e.id}
                    label={`Delete ${categoryOf(e.category).label.toLowerCase()} ${formatMoney(Number(e.amountHome), home)}`}
                    category={category}
                    country={country}
                  >
                    <ExpenseRow expense={e} home={home} />
                  </SwipeToDelete>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
