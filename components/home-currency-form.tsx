"use client";

import { Coins } from "lucide-react";
import { useActionState, useState } from "react";
import { saveHomeCurrency } from "@/app/actions";

export type CurrencyChoice = { code: string; name: string };

/** One select with the trip currencies first, then every other currency. */
export function CurrencySelect({
  main,
  other,
  value,
  onChange,
  defaultValue,
  className = "field",
}: {
  main: CurrencyChoice[];
  other: CurrencyChoice[];
  value?: string;
  onChange?: (code: string) => void;
  defaultValue?: string;
  className?: string;
}) {
  return (
    <select
      className={className}
      name="homeCurrency"
      value={value}
      defaultValue={defaultValue}
      onChange={onChange ? (e) => onChange(e.target.value) : undefined}
    >
      <optgroup label="Common">
        {main.map((c) => (
          <option key={c.code} value={c.code}>
            {c.code} · {c.name}
          </option>
        ))}
      </optgroup>
      <optgroup label="Every other currency">
        {other.map((c) => (
          <option key={c.code} value={c.code}>
            {c.code} · {c.name}
          </option>
        ))}
      </optgroup>
    </select>
  );
}

/**
 * The Trip screen card that changes the home currency. Changing it converts
 * every saved expense at the rate of its own day, so it asks first.
 */
export function HomeCurrencyForm({
  home,
  main,
  other,
  hasExpenses,
}: {
  home: string;
  main: CurrencyChoice[];
  other: CurrencyChoice[];
  hasExpenses: boolean;
}) {
  const [state, action, pending] = useActionState(saveHomeCurrency, undefined);
  const [choice, setChoice] = useState(home);
  // After a switch the page comes back with the new home currency: follow it.
  const [shownHome, setShownHome] = useState(home);
  if (shownHome !== home) {
    setShownHome(home);
    setChoice(home);
  }
  const changed = choice !== home;

  return (
    <section id="home-currency" aria-labelledby="home-currency-heading" className="card scroll-mt-4 overflow-hidden">
      <div className="flex gap-3 p-5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line">
          <Coins size={20} strokeWidth={1.75} aria-hidden />
        </span>
        <div>
          <h2 id="home-currency-heading" className="font-semibold">
            Home currency
          </h2>
          <p className="mt-1 text-sm text-muted">
            Every total, chart and share link is shown in {home}. Expenses keep the currency you paid in.
          </p>
        </div>
      </div>
      <form
        // React resets a form after its action. A new key draws it again with the new choice.
        key={home}
        action={action}
        className="flex flex-col gap-3 border-t border-line p-4"
        onSubmit={(event) => {
          if (
            hasExpenses &&
            !window.confirm(
              `Show every total in ${choice}? Each expense and voucher is converted at the rate of its own day. You can switch back at any time.`,
            )
          ) {
            event.preventDefault();
          }
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-medium">
          Show totals in
          <CurrencySelect main={main} other={other} value={choice} onChange={setChoice} />
        </label>
        {state?.error && (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        )}
        {state?.done && !changed && !pending && (
          <p role="status" className="text-sm text-muted">
            Done. Every amount is now in {state.done}.
          </p>
        )}
        <button
          type="submit"
          disabled={!changed || pending}
          className="min-h-12 w-full rounded-full bg-accent font-semibold text-accent-ink disabled:opacity-40"
        >
          {pending ? "Converting every amount" : changed ? `Switch to ${choice}` : `Using ${home}`}
        </button>
      </form>
    </section>
  );
}
