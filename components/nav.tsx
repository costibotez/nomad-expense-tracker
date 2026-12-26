"use client";

import { routes } from "@/lib/routes";
import { ChartPie, Map, Plus, ReceiptText } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV_ITEMS = [
  { href: routes.overview, label: "Overview", Icon: ChartPie },
  { href: routes.expenses, label: "Expenses", Icon: ReceiptText },
  { href: routes.app, label: "Add expense", Icon: Plus },
  { href: routes.trip, label: "Trip", Icon: Map },
];

/** Tab size and gap in px; the thumb steps by their sum. */
const TAB = 52;
const GAP = 8;

export function Nav() {
  // Vouchers and deposits open from the Trip screen, so Trip stays marked there.
  const current = usePathname();
  const pathname = [routes.vouchers, routes.deposits].some((r) => current.startsWith(r)) ? routes.trip : current;
  const active = NAV_ITEMS.findIndex(({ href }) => (href === routes.app ? pathname === routes.app : pathname.startsWith(href)));
  return (
    <>
      <div className="dock-fade lg:hidden" aria-hidden />
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+14px)] z-10 flex justify-center lg:hidden"
      >
        <ul
          className="relative flex items-center gap-2 rounded-full bg-pill p-1.5 shadow-[0_12px_32px_-10px_rgba(0,0,0,0.55)]"
          style={{ border: "1px solid var(--pill-line)" }}
        >
          {/* One white disc springs between tabs instead of each tab lighting up. */}
          <span
            aria-hidden
            className={`tab-thumb absolute top-1.5 left-1.5 size-[52px] rounded-full bg-white ${active < 0 ? "opacity-0" : ""}`}
            style={{ translate: `${Math.max(active, 0) * (TAB + GAP)}px 0` }}
          />
          {NAV_ITEMS.map(({ href, label, Icon }, i) => {
            const on = i === active;
            return (
              <li key={href} className="relative">
                {/* A full prefetch carries the cached screen, so the tab opens at once. */}
                <Link
                  href={href}
                  prefetch
                  aria-label={label}
                  aria-current={on ? "page" : undefined}
                  className={`press-deep flex size-[52px] items-center justify-center rounded-full ${
                    on ? "text-[#0a0a0a]" : "text-white/70"
                  }`}
                >
                  <span className={`tab-icon ${on ? "scale-110" : ""}`}>
                    <Icon size={22} strokeWidth={on ? 2.25 : 1.75} aria-hidden />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
