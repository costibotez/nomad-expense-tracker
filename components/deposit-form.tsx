"use client";

import { useActionState, useEffect, useState, useSyncExternalStore } from "react";
import { saveDeposit } from "@/app/actions";
import type { FormLeg } from "@/components/expense-form";
import { Hero } from "@/components/ui";
import { CURRENCIES, DEPOSIT_CATEGORIES } from "@/lib/constants";
import { formatMoney, formatShortDate } from "@/lib/format";

/** A saved deposit, or the start of a new one filled in from its booking. */
export type FormDeposit = {
  id?: number;
  note: string;
  currency: string;
  amount: string;
  rate: string | null;
  date: string | null;
  dueOn: string | null;
  category: string;
  legId: number | null;
};

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

const subscribeNever = () => () => {};

function parseNumber(raw: string) {
  const cleaned = raw.replace(/\s/g, "").replace(",", ".");
  return /^\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : NaN;
}

const trimRate = (rate: number) => String(Number(rate.toPrecision(8)));

type Lookup = { key: string; rate: number | null };

/** Money held by a host or a rental shop until check out. It counts as spending until it is back. */
export function DepositForm({
  legs,
  deposit,
  homeCurrency,
  serverToday,
  title,
  headerAction,
}: {
  legs: FormLeg[];
  deposit?: FormDeposit;
  homeCurrency: string;
  serverToday: string;
  title: string;
  headerAction?: React.ReactNode;
}) {
  const [state, action, pending] = useActionState(saveDeposit, undefined);
  const today = useSyncExternalStore(subscribeNever, localToday, () => serverToday);

  // Without a booking to copy, a new deposit follows the leg of its date, like an expense.
  const [note, setNote] = useState(deposit?.note ?? "");
  const [amount, setAmount] = useState(deposit?.amount ? String(Number(deposit.amount)) : "");
  const [currencyChoice, setCurrencyChoice] = useState<string | null>(deposit?.currency ?? null);
  const [dateChoice, setDateChoice] = useState<string | null>(deposit?.date ?? null);
  const [dueOn, setDueOn] = useState(deposit?.dueOn ?? "");
  const [category, setCategory] = useState(deposit?.category ?? "accommodation");
  const [legChoice, setLegChoice] = useState<number | null | undefined>(deposit ? deposit.legId : undefined);
  const [rateChoice, setRateChoice] = useState<string | null>(
    deposit?.rate && deposit.currency !== homeCurrency ? trimRate(Number(deposit.rate)) : null,
  );
  const [lookup, setLookup] = useState<Lookup | null>(null);

  const date = dateChoice ?? today;
  const legByDate = legs.find((l) => l.startDate <= date && date <= l.endDate) ?? null;
  const legId = legChoice === undefined ? (legByDate?.id ?? null) : legChoice;
  const currency = currencyChoice ?? legs.find((l) => l.id === legId)?.currency ?? homeCurrency;
  const currencyCodes = [
    ...new Set([homeCurrency, ...CURRENCIES.map((c) => c.code), ...legs.map((l) => l.currency), ...(deposit ? [deposit.currency] : [])]),
  ];

  const lookupKey = `${currency}|${date}`;
  const needsLookup = currency !== homeCurrency && rateChoice === null;
  useEffect(() => {
    if (!needsLookup) return;
    const [c, d] = lookupKey.split("|");
    const controller = new AbortController();
    fetch(`/api/rate?currency=${c}&date=${d}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : { rate: null }))
      .then((json: { rate: number | null }) => setLookup({ key: lookupKey, rate: json.rate }))
      .catch((error: unknown) => {
        if ((error as Error).name !== "AbortError") setLookup({ key: lookupKey, rate: null });
      });
    return () => controller.abort();
  }, [lookupKey, needsLookup]);

  const lookedUp = lookup?.key === lookupKey ? lookup.rate : null;
  const rateText = currency === homeCurrency ? "1" : (rateChoice ?? (lookedUp ? trimRate(lookedUp) : ""));
  const rate = parseNumber(rateText);
  const amountNumber = parseNumber(amount);
  const inHome = Number.isFinite(amountNumber) && rate > 0 ? amountNumber / rate : null;

  return (
    <form action={action} className="flex flex-col gap-5">
      {deposit?.id && <input type="hidden" name="id" value={deposit.id} />}
      <input type="hidden" name="category" value={category} />

      <Hero title={title} subtitle="Money you get back when you check out" action={headerAction}>
        <div className="mt-6 flex items-end gap-3">
          <label className="min-w-0 flex-1">
            <span className="block text-xs text-hero-muted">Deposit</span>
            <input
              className="tabular w-full bg-transparent py-1 text-[44px] leading-tight font-semibold tracking-tight text-hero-ink placeholder:text-hero-ink/30 focus-visible:outline-none"
              style={{ fontSize: 44 }}
              name="amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </label>
          <label className="mb-2 shrink-0">
            <span className="sr-only">Currency</span>
            <select
              className="field field-dark w-auto rounded-full pr-8 font-semibold"
              name="currency"
              value={currency}
              onChange={(e) => {
                setCurrencyChoice(e.target.value);
                setRateChoice(null);
              }}
            >
              {currencyCodes.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="tabular mt-1 min-h-5 text-sm text-hero-muted" aria-live="polite">
          {inHome !== null && currency !== homeCurrency
            ? `About ${formatMoney(inHome, homeCurrency)} until you get it back`
            : "Counts as spending until you get it back"}
        </p>
      </Hero>

      <div className="card flex flex-col gap-4 p-4">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Held by
          <input
            className="field"
            name="note"
            maxLength={300}
            autoComplete="off"
            placeholder="Guesthouse or rental shop"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            required
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Deposit for
          <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
            {DEPOSIT_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Paid on
          <input
            className="field"
            type="date"
            name="date"
            value={date}
            onChange={(e) => setDateChoice(e.target.value || null)}
            required
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Get it back on
          <input
            className="field"
            type="date"
            name="dueOn"
            value={dueOn}
            min={date}
            onChange={(e) => setDueOn(e.target.value)}
          />
          <span className="text-xs font-normal text-muted">Optional. Usually the day you check out or bring the motorbike back.</span>
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Trip leg
          <select
            className="field"
            name="legId"
            value={legId ?? ""}
            onChange={(e) => setLegChoice(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">Not tied to a leg</option>
            {legs.map((l) => (
              <option key={l.id} value={l.id}>
                {l.flag} {l.country}: {l.cities} ({formatShortDate(l.startDate)})
              </option>
            ))}
          </select>
        </label>

        {currency !== homeCurrency && (
          <label className="flex flex-col gap-1 text-sm font-medium">
            {currency} for one {homeCurrency}
            <input
              className="field tabular"
              name="rate"
              inputMode="decimal"
              autoComplete="off"
              value={rateText}
              onChange={(e) => setRateChoice(e.target.value)}
            />
          </label>
        )}
      </div>

      {state?.error && (
        <p role="alert" className="px-1 text-sm text-danger">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="min-h-14 rounded-full bg-brand text-base font-semibold text-brand-ink disabled:opacity-60"
      >
        {pending ? "Saving" : deposit?.id ? "Save changes" : "Add deposit"}
      </button>
    </form>
  );
}
