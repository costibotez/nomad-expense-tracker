"use client";

import { ChartPie, Map, Plus, ReceiptText } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FamilyMark } from "@/components/family-mark";
import { APP_NAME } from "@/lib/brand";
import { routes } from "@/lib/routes";

const ITEMS = [
  { href: routes.overview, label: "Overview", Icon: ChartPie },
  { href: routes.expenses, label: "Expenses", Icon: ReceiptText },
  { href: routes.trip, label: "Trip", Icon: Map },
];

/** Item height plus gap in px; the highlight steps by this. */
const STEP = 48 + 4;

/**
 * Desktop navigation, the wide-screen twin of the bottom pill: the app name,
 * the primary action within reach at the top, and the sections below with one
 * highlight that springs between them. Hidden below the lg breakpoint, where
 * the pill takes over, so the phone layout is unchanged.
 */
export function Sidebar() {
  // Vouchers and deposits open from the Trip screen, so Trip stays marked there.
  const current = usePathname();
  const pathname = [routes.vouchers, routes.deposits].some((r) => current.startsWith(r)) ? routes.trip : current;
  const active = ITEMS.findIndex(({ href }) => pathname.startsWith(href));
  const adding = pathname === routes.app;
  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col gap-7 border-r border-line bg-bg px-4 py-6 lg:flex">
      <Link href={routes.overview} className="press flex items-center gap-3 px-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" width={36} height={36} className="size-9" />
        <span className="truncate text-lg font-bold tracking-tight">{APP_NAME}</span>
      </Link>

      <Link
        href={routes.app}
        prefetch
        aria-current={adding ? "page" : undefined}
        className="press flex h-13 items-center justify-center gap-2 rounded-2xl bg-brand px-4 text-[17px] font-semibold text-brand-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_10px_24px_-12px_var(--brand)]"
      >
        <Plus size={22} strokeWidth={2.4} aria-hidden />
        Add expense
      </Link>

      <nav aria-label="Sections">
        <ul className="relative flex flex-col gap-1">
          <span
            aria-hidden
            className={`tab-thumb absolute inset-x-0 top-0 h-12 rounded-2xl bg-field ${active < 0 ? "opacity-0" : ""}`}
            style={{ translate: `0 ${Math.max(active, 0) * STEP}px` }}
          />
          {ITEMS.map(({ href, label, Icon }, i) => {
            const on = i === active;
            return (
              <li key={href} className="relative">
                <Link
                  href={href}
                  prefetch
                  aria-current={on ? "page" : undefined}
                  className={`press flex h-12 items-center gap-3 rounded-2xl px-3 text-[17px] font-semibold ${
                    on ? "text-ink" : "text-muted hover:text-ink"
                  }`}
                >
                  <span className={`tab-icon ${on ? "scale-110" : ""}`}>
                    <Icon size={22} strokeWidth={on ? 2.25 : 1.75} aria-hidden />
                  </span>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <FamilyMark link className="mt-auto px-2 text-muted hover:text-ink" />
    </aside>
  );
}
