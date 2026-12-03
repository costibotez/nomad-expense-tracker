import { routes } from "@/lib/routes";
import { desc, eq, isNull, type SQL } from "drizzle-orm";
import { Download } from "lucide-react";
import { ExpenseFilters } from "@/components/expense-filters";
import { ExpenseRow } from "@/components/expense-row";
import { SwipeToDelete } from "@/components/swipe-to-delete";
import { columns, Hero } from "@/components/ui";
import { CATEGORIES, CATEGORY_IDS, categoryOf } from "@/lib/constants";
import { expenses, legs } from "@/lib/db/schema";
import { formatDay, formatEuro } from "@/lib/format";
import { Roll } from "@/components/motion";
import { expensesWithLeg, getLegs, NO_LEG } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export default async function ExpensesPage({ searchParams }: PageProps<"/app/expenses">) {
  const params = await searchParams;
  const category = typeof params.category === "string" ? params.category : "";
  const country = typeof params.country === "string" ? params.country : "";

  const filters: SQL[] = [];
  if (CATEGORY_IDS.includes(category)) filters.push(eq(expenses.category, category));
  if (country === NO_LEG) filters.push(isNull(expenses.legId));
  else if (country) filters.push(eq(legs.country, country));

  const userId = await requireUser();
  const [rows, allLegs] = await Promise.all([
    expensesWithLeg(userId, ...filters).orderBy(desc(expenses.date), desc(expenses.id)),
    getLegs(userId),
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
    day.total += Number(row.amountEur);
  }
  const total = rows.reduce((sum, r) => sum + Number(r.amountEur), 0);
  const filtered = filters.length > 0;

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
            <Roll value={formatEuro(total)} />
          </p>
          <p className="tabular text-sm text-hero-muted">
            {rows.length} {rows.length === 1 ? "expense" : "expenses"}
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
              <span>{formatEuro(day.total)}</span>
            </h2>
            <ul className="card divide-y divide-line overflow-hidden">
              {day.rows.map((e) => (
                <li key={e.id}>
                  <SwipeToDelete
                    id={e.id}
                    label={`Delete ${categoryOf(e.category).label.toLowerCase()} ${formatEuro(Number(e.amountEur))}`}
                    category={category}
                    country={country}
                  >
                    <ExpenseRow expense={e} />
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
