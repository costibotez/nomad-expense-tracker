"use client";

import { useActionState, useEffect, useState, useSyncExternalStore } from "react";
import { saveVoucher } from "@/app/actions";
import type { FormLeg } from "@/components/expense-form";
import { Hero } from "@/components/ui";
import { CATEGORIES, CURRENCIES } from "@/lib/constants";
import { formatMoney, formatShortDate } from "@/lib/format";

export type FormVoucherFull = {
  id: number;
  issuer: string;
  currency: string;
  amount: string;
  rate: string;
  issuedOn: string;
  expiresOn: string | null;
  note: string;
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

/** A voucher given instead of a cash refund. Its value counts as money back. */
export function VoucherForm({
  legs,
  voucher,
  homeCurrency,
  serverToday,
  title,
  headerAction,
}: {
  legs: FormLeg[];
  voucher?: FormVoucherFull;
  homeCurrency: string;
  serverToday: string;
  title: string;
  headerAction?: React.ReactNode;
}) {
  const [state, action, pending] = useActionState(saveVoucher, undefined);
  const today = useSyncExternalStore(subscribeNever, localToday, () => serverToday);

  const [issuer, setIssuer] = useState(voucher?.issuer ?? "");
  const [amount, setAmount] = useState(voucher ? String(Number(voucher.amount)) : "");
  const [currency, setCurrency] = useState(voucher?.currency ?? homeCurrency);
  const [issuedChoice, setIssuedChoice] = useState<string | null>(voucher?.issuedOn ?? null);
  const [expiresOn, setExpiresOn] = useState(voucher?.expiresOn ?? "");
  const [category, setCategory] = useState(voucher?.category ?? "flights");
  const [legId, setLegId] = useState<number | null>(voucher?.legId ?? null);
  const [note, setNote] = useState(voucher?.note ?? "");
  const [rateChoice, setRateChoice] = useState<string | null>(
    voucher && voucher.currency !== homeCurrency ? trimRate(Number(voucher.rate)) : null,
  );
  const [lookup, setLookup] = useState<Lookup | null>(null);

  const issuedOn = issuedChoice ?? today;
  const currencyCodes = [
    ...new Set([homeCurrency, ...CURRENCIES.map((c) => c.code), ...legs.map((l) => l.currency), ...(voucher ? [voucher.currency] : [])]),
  ];

  const lookupKey = `${currency}|${issuedOn}`;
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
      {voucher && <input type="hidden" name="id" value={voucher.id} />}
      <input type="hidden" name="category" value={category} />

      <Hero title={title} subtitle="Credit you got back instead of money" action={headerAction}>
        <div className="mt-6 flex items-end gap-3">
          <label className="min-w-0 flex-1">
            <span className="block text-xs text-hero-muted">Voucher value</span>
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
                setCurrency(e.target.value);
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
          {inHome !== null ? `${formatMoney(inHome, homeCurrency)} back in your totals` : "Counts as money back in your totals"}
        </p>
      </Hero>

      <div className="card flex flex-col gap-4 p-4">
        <label className="flex flex-col gap-1 text-sm font-medium">
          From
          <input
            className="field"
            name="issuer"
            maxLength={80}
            autoComplete="off"
            placeholder="Airline or booking site"
            value={issuer}
            onChange={(e) => setIssuer(e.target.value)}
            required
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Refund for
          <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Issued on
          <input
            className="field"
            type="date"
            name="issuedOn"
            value={issuedOn}
            onChange={(e) => setIssuedChoice(e.target.value || null)}
            required
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Expires on
          <input
            className="field"
            type="date"
            name="expiresOn"
            value={expiresOn}
            min={issuedOn}
            onChange={(e) => setExpiresOn(e.target.value)}
          />
          <span className="text-xs font-normal text-muted">Optional. Vouchers close to expiry are listed first.</span>
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Trip leg
          <select
            className="field"
            name="legId"
            value={legId ?? ""}
            onChange={(e) => setLegId(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">Not tied to a leg</option>
            {legs.map((l) => (
              <option key={l.id} value={l.id}>
                {l.flag} {l.country}: {l.cities} ({formatShortDate(l.startDate)})
              </option>
            ))}
          </select>
          <span className="text-xs font-normal text-muted">Pick the leg of the refunded booking, so its total goes down.</span>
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

        <label className="flex flex-col gap-1 text-sm font-medium">
          Note
          <input
            className="field"
            name="note"
            maxLength={300}
            autoComplete="off"
            placeholder="Optional, such as the voucher code"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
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
        {pending ? "Saving" : voucher ? "Save changes" : "Add voucher"}
      </button>
    </form>
  );
}
