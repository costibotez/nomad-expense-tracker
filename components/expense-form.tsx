"use client";

import { useActionState, useEffect, useState, useSyncExternalStore } from "react";
import { saveExpense, type FormState } from "@/app/actions";
import { useOnline } from "@/components/offline-sync";
import { Hero } from "@/components/ui";
import { CategoryIcon } from "@/lib/icons";
import { CATEGORIES, CURRENCIES } from "@/lib/constants";
import { formatAmount, formatMoney, formatShortDate, isIsoDate } from "@/lib/format";
import { enqueueExpense, isNetworkError } from "@/lib/offline-queue";
import type { FormVoucher } from "@/lib/vouchers";

export type FormLeg = {
  id: number;
  country: string;
  flag: string;
  cities: string;
  startDate: string;
  endDate: string;
  currency: string;
};

export type FormExpense = {
  id: number;
  date: string;
  amount: string;
  currency: string;
  category: string;
  note: string;
  legId: number | null;
  rate: string;
  voucherId?: number | null;
  voucherAmount?: string | null;
};

function localToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

const subscribeNever = () => () => {};

function parseNumber(raw: string) {
  const cleaned = raw.replace(/\s/g, "").replace(",", ".");
  return /^\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : NaN;
}

function trimRate(rate: number) {
  return String(Number(rate.toPrecision(8)));
}

type Lookup = { key: string; rate: number | null };

type State = FormState | { queued: true };

const field = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
};

export function ExpenseForm({
  legs,
  vouchers = [],
  homeCurrency,
  expense,
  serverToday,
  title,
  headerAction,
}: {
  legs: FormLeg[];
  vouchers?: FormVoucher[];
  /** The currency totals are shown in. Rates are per one unit of it. */
  homeCurrency: string;
  expense?: FormExpense;
  serverToday: string;
  title: string;
  headerAction?: React.ReactNode;
}) {

  // The phone knows the local calendar date, the server only knows its own.
  const today = useSyncExternalStore(subscribeNever, localToday, () => serverToday);

  const [amount, setAmount] = useState(expense ? String(Number(expense.amount)) : "");
  const [category, setCategory] = useState(expense?.category ?? "");
  const [note, setNote] = useState(expense?.note ?? "");
  const [dateChoice, setDateChoice] = useState<string | null>(expense?.date ?? null);
  // undefined means "follow the date", null means "not tied to a leg".
  const [legChoice, setLegChoice] = useState<number | null | undefined>(
    expense ? expense.legId : undefined,
  );
  const [currencyChoice, setCurrencyChoice] = useState<string | null>(expense?.currency ?? null);
  const [rateChoice, setRateChoice] = useState<string | null>(
    expense && expense.currency !== homeCurrency ? trimRate(Number(expense.rate)) : null,
  );
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [voucherChoice, setVoucherChoice] = useState<number | null>(expense?.voucherId ?? null);
  const [voucherAmountChoice, setVoucherAmountChoice] = useState<string | null>(
    expense?.voucherAmount ? String(Number(expense.voucherAmount)) : null,
  );

  const online = useOnline();

  /**
   * Without a connection a new expense is kept on the phone and sent later.
   * The server checks it again then, so this only catches the obvious slips.
   */
  function keepOnPhone(formData: FormData): State {
    const amountText = field(formData, "amount");
    const date = field(formData, "date");
    const category = field(formData, "category");
    if (!(parseNumber(amountText) > 0)) return { error: "Enter an amount above zero." };
    if (!category) return { error: "Choose a category." };
    if (!isIsoDate(date)) return { error: "Choose a valid date." };
    enqueueExpense({
      amount: amountText,
      currency: field(formData, "currency"),
      category,
      date,
      note: field(formData, "note").slice(0, 300),
      legId: field(formData, "legId"),
      rate: field(formData, "currency") === homeCurrency ? "" : field(formData, "rate"),
      home: homeCurrency,
      voucherId: field(formData, "voucherId"),
      voucherAmount: field(formData, "voucherAmount"),
    });
    // A clean form for the next expense, as after an online save.
    setAmount("");
    setCategory("");
    setNote("");
    setDateChoice(null);
    setLegChoice(undefined);
    setCurrencyChoice(null);
    setRateChoice(null);
    setVoucherChoice(null);
    setVoucherAmountChoice(null);
    return { queued: true };
  }

  const [state, action, pending] = useActionState(async (prev: State, formData: FormData): Promise<State> => {
    if (!navigator.onLine) {
      if (expense) return { error: "You are offline. Changes to a saved expense need a connection." };
      return keepOnPhone(formData);
    }
    try {
      return await saveExpense(prev && "queued" in prev ? undefined : prev, formData);
    } catch (error) {
      // The phone thought it was online, but the request never reached the server.
      if (!expense && isNetworkError(error)) return keepOnPhone(formData);
      throw error;
    }
  }, undefined);

  const date = dateChoice ?? today;
  const legByDate = legs.find((l) => l.startDate <= date && date <= l.endDate) ?? null;
  const legId = legChoice === undefined ? (legByDate?.id ?? null) : legChoice;
  const leg = legs.find((l) => l.id === legId) ?? null;
  const currency = currencyChoice ?? leg?.currency ?? homeCurrency;

  // The trip currencies, plus any other currency a leg or this expense uses.
  const currencyCodes = [
    ...new Set([homeCurrency, ...CURRENCIES.map((c) => c.code), ...legs.map((l) => l.currency), ...(expense ? [expense.currency] : [])]),
  ];

  const lookupKey = `${currency}|${date}`;
  const needsLookup = currency !== homeCurrency && rateChoice === null;

  useEffect(() => {
    if (!needsLookup) return;
    const [lookupCurrency, lookupDate] = lookupKey.split("|");
    const controller = new AbortController();
    fetch(`/api/rate?currency=${lookupCurrency}&date=${lookupDate}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : { rate: null }))
      .then((json: { rate: number | null }) => setLookup({ key: lookupKey, rate: json.rate }))
      .catch((error: unknown) => {
        if ((error as Error).name !== "AbortError") setLookup({ key: lookupKey, rate: null });
      });
    return () => controller.abort();
  }, [lookupKey, needsLookup, online]); // Going back online looks the rate up again.

  const lookupDone = lookup?.key === lookupKey;
  const lookedUpRate = lookupDone ? lookup.rate : null;
  const rateText =
    currency === homeCurrency ? "1" : (rateChoice ?? (lookedUpRate ? trimRate(lookedUpRate) : ""));
  const rate = parseNumber(rateText);
  const amountNumber = parseNumber(amount);
  const inHome =
    Number.isFinite(amountNumber) && Number.isFinite(rate) && rate > 0 ? amountNumber / rate : null;

  // The part of a booking a voucher pays for, in the voucher currency. It never goes past what is left.
  const voucher = vouchers.find((v) => v.id === voucherChoice) ?? null;
  let voucherDefault = "";
  if (voucher && Number.isFinite(amountNumber)) {
    const inVoucherCurrency =
      voucher.currency === currency ? amountNumber : inHome !== null ? inHome * voucher.rate : NaN;
    if (Number.isFinite(inVoucherCurrency)) {
      voucherDefault = String(Math.round(Math.min(inVoucherCurrency, voucher.left) * 100) / 100);
    }
  }
  const voucherAmountText = voucherAmountChoice ?? voucherDefault;

  let rateHint = "";
  if (currency !== homeCurrency) {
    if (rateChoice !== null) rateHint = "Your own rate";
    else if (!online && !lookedUpRate) rateHint = "Offline. Leave it empty to look it up when it syncs";
    else if (!lookupDone) rateHint = "Looking up the rate";
    else if (lookedUpRate) rateHint = `Rate for ${formatShortDate(date)}`;
    else rateHint = "No rate found, type it in";
  }

  return (
    <form action={action} className="flex flex-col gap-5">
      {expense && <input type="hidden" name="id" value={expense.id} />}
      <input type="hidden" name="category" value={category} />

      <Hero title={title} subtitle={leg ? `${leg.flag} ${leg.country}: ${leg.cities}` : "Not tied to a leg"} action={headerAction}>
        <div className="mt-6 flex items-end gap-3">
          <label className="min-w-0 flex-1">
            <span className="block text-xs text-hero-muted">Amount</span>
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
          {currency === homeCurrency
            ? `Paid in ${homeCurrency}, your home currency`
            : inHome !== null
              ? `About ${formatMoney(inHome, homeCurrency)}`
              : (CURRENCIES.find((c) => c.code === currency)?.name ?? currency)}
        </p>
      </Hero>

      <fieldset>
        <legend className="mb-3 px-1 text-sm font-medium">Category</legend>
        <div className="grid grid-cols-3 gap-x-2 gap-y-4">
          {CATEGORIES.map((c) => {
            const selected = c.id === category;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setCategory(c.id)}
                className="flex flex-col items-center gap-2 text-center text-xs leading-tight"
              >
                <span
                  className={`flex size-14 items-center justify-center rounded-full border ${
                    selected ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface text-ink"
                  }`}
                >
                  <CategoryIcon id={c.id} size={22} />
                </span>
                <span className={selected ? "font-semibold text-ink" : "text-muted"}>{c.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="card flex flex-col gap-4 p-4">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Note
        <input
          className="field"
          name="note"
          maxLength={300}
          autoComplete="off"
          placeholder="Optional"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>

      <div className="flex flex-col gap-4">
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
          Date
          <input
            className="field"
            type="date"
            name="date"
            value={date}
            onChange={(e) => {
              setDateChoice(e.target.value || null);
              if (!expense) {
                // A new date may fall in another leg with another currency.
                setLegChoice(undefined);
              }
            }}
            required
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
          Trip leg
          <select
            className="field"
            name="legId"
            value={legId ?? ""}
            onChange={(e) => {
              setLegChoice(e.target.value ? Number(e.target.value) : null);
              if (!expense) {
                setCurrencyChoice(null);
                setRateChoice(null);
              }
            }}
          >
            <option value="">Not tied to a leg</option>
            {legs.map((l) => (
              <option key={l.id} value={l.id}>
                {l.flag} {l.country}: {l.cities} ({formatShortDate(l.startDate)})
              </option>
            ))}
          </select>
        </label>
      </div>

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
          <span className="flex items-center justify-between text-xs font-normal text-muted">
            <span aria-live="polite">{rateHint}</span>
            {rateChoice !== null && (
              <button type="button" className="underline" onClick={() => setRateChoice(null)}>
                Look up the rate again
              </button>
            )}
          </span>
        </label>
      )}

      </div>

      {vouchers.length > 0 && (
        <div className="card flex flex-col gap-4 p-4">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Paid with a voucher
            <select
              className="field"
              name="voucherId"
              value={voucherChoice ?? ""}
              onChange={(e) => {
                setVoucherChoice(e.target.value ? Number(e.target.value) : null);
                setVoucherAmountChoice(null);
              }}
            >
              <option value="">No voucher</option>
              {vouchers.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.issuer}: {formatAmount(v.left, v.currency)} left
                </option>
              ))}
            </select>
          </label>
          {voucher && (
            <label className="flex flex-col gap-1 text-sm font-medium">
              Taken from the voucher in {voucher.currency}
              <input
                className="field tabular"
                name="voucherAmount"
                inputMode="decimal"
                autoComplete="off"
                value={voucherAmountText}
                onChange={(e) => setVoucherAmountChoice(e.target.value)}
              />
              <span className="text-xs font-normal text-muted">
                The booking still counts as spending in full. The voucher was already counted as a refund
                {voucher.expiresOn ? `. It expires on ${formatShortDate(voucher.expiresOn)}` : ""}.
              </span>
            </label>
          )}
        </div>
      )}

      {state && "queued" in state && (
        <p role="status" className="card px-5 py-3 text-sm">
          Saved on this phone. It is added to your expenses when you are back online.
        </p>
      )}

      {state && "error" in state && state.error && (
        <p role="alert" className="px-1 text-sm text-danger">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="min-h-14 rounded-full bg-brand text-base font-semibold text-brand-ink disabled:opacity-60"
      >
        {pending ? "Saving" : expense ? "Save changes" : online ? "Add expense" : "Save on this phone"}
      </button>
    </form>
  );
}
