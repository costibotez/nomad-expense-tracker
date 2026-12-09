"use client";

import { CloudOff, TriangleAlert, X } from "lucide-react";
import { useOnline, useQueue } from "@/components/offline-sync";
import { categoryOf } from "@/lib/constants";
import { formatAmount, formatShortDate } from "@/lib/format";
import { discardQueued } from "@/lib/offline-queue";

/** Expenses logged offline that have not reached the server yet. */
export function PendingExpenses({ home }: { home: string }) {
  const { items } = useQueue();
  const online = useOnline();
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="pending-heading">
      <h2 id="pending-heading" className="mb-1 px-1 text-sm font-medium text-muted">
        Waiting to sync
      </h2>
      <p className="mb-2 px-1 text-xs text-muted">
        {online
          ? "These are on this phone only. They are sent to your database now."
          : "These are on this phone only. They are sent as soon as you are back online."}
      </p>
      <ul className="card divide-y divide-line">
        {items.map((item) => {
          const label = categoryOf(item.category).label;
          return (
            <li key={item.clientId} className="flex items-center gap-3 py-3 pr-2 pl-4">
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-full border ${
                  item.error ? "border-danger text-danger" : "border-line text-muted"
                }`}
              >
                {item.error ? <TriangleAlert size={18} aria-hidden /> : <CloudOff size={18} aria-hidden />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {label}
                  {item.note && <span className="font-normal text-muted">: {item.note}</span>}
                </p>
                <p className={`truncate text-xs ${item.error ? "text-danger" : "text-muted"}`}>
                  {item.error ?? `${formatShortDate(item.date)}${item.rate || item.currency === home ? "" : ", rate looked up on sync"}`}
                </p>
              </div>
              <span className="tabular shrink-0 text-sm font-semibold">
                {formatAmount(Number(item.amount.replace(/\s/g, "").replace(",", ".")), item.currency)}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (item.error || confirm(`Discard this ${label.toLowerCase()} expense? It has not been saved yet.`)) {
                    discardQueued(item.clientId);
                  }
                }}
                aria-label={`Discard ${label.toLowerCase()} ${item.amount} ${item.currency}`}
                className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted"
              >
                <X size={18} aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
