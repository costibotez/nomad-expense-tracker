import { daysBetween, formatShortDate } from "./format";

/** The part of a deposit that still counts as spending, in its own and in the home currency. */
export function keptOfDeposit(paid: number, returned: number, rate: number) {
  const amount = Math.max(0, Math.round((paid - returned) * 100) / 100);
  return { amount, amountHome: Math.round((amount / rate) * 100) / 100 };
}

/** When a deposit that is still held should come back. */
export function depositDue(dueOn: string | null, today: string) {
  if (!dueOn) return { text: "No return date", urgent: false };
  if (dueOn < today) return { text: `Was due back ${formatShortDate(dueOn)}`, urgent: true };
  const days = daysBetween(today, dueOn) - 1;
  if (days === 0) return { text: "Due back today", urgent: true };
  return { text: `Due back ${formatShortDate(dueOn)} · in ${days} ${days === 1 ? "day" : "days"}`, urgent: false };
}
