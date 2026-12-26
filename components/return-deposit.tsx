"use client";

import { useActionState, useState, useSyncExternalStore } from "react";
import { Check } from "lucide-react";
import { returnDeposit } from "@/app/actions";

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

const subscribeNever = () => () => {};

/**
 * Marks a deposit as returned. On the list it is one button for the full amount
 * today. With `details` it also asks how much came back and when.
 */
export function ReturnDeposit({
  id,
  holder,
  amount,
  currency,
  serverToday,
  details = false,
}: {
  id: number;
  holder: string;
  amount: number;
  currency: string;
  serverToday: string;
  details?: boolean;
}) {
  const [state, action, pending] = useActionState(returnDeposit, undefined);
  // The phone knows the local calendar date, the server only knows its own.
  const today = useSyncExternalStore(subscribeNever, localToday, () => serverToday);
  const [back, setBack] = useState(String(amount));
  const [dateChoice, setDateChoice] = useState<string | null>(null);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />
      {details ? (
        <>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Amount you got back in {currency}
            <input
              className="field tabular"
              name="amount"
              inputMode="decimal"
              autoComplete="off"
              value={back}
              onChange={(e) => setBack(e.target.value)}
              required
            />
            <span className="text-xs font-normal text-muted">
              Got back less? Enter what you received. The part they kept stays as spending.
            </span>
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Returned on
            <input
              className="field"
              type="date"
              name="returnedOn"
              value={dateChoice ?? today}
              onChange={(e) => setDateChoice(e.target.value || null)}
              required
            />
          </label>
        </>
      ) : (
        <input type="hidden" name="returnedOn" value={today} />
      )}
      {state?.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        aria-label={details ? undefined : `Got the deposit back from ${holder}`}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-accent font-semibold text-accent-ink disabled:opacity-60"
      >
        <Check size={18} aria-hidden />
        {pending ? "Saving" : details ? "Mark as returned" : "Got it back"}
      </button>
    </form>
  );
}
