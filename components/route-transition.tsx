"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { NAV_ITEMS } from "@/components/nav";
import { routes } from "@/lib/routes";

const tabIndex = (path: string) => {
  const i = NAV_ITEMS.findIndex((n) => (n.href === routes.app ? path === routes.app : path.startsWith(n.href)));
  return i < 0 ? 0 : i;
};

/**
 * Switching tab slides the screen in from the side of the tab you moved to.
 * It restarts the animation on #app-main rather than wrapping the page, so it
 * can sit in its own Suspense boundary: with cacheComponents, usePathname
 * suspends below routes with request-time params (see the usePathname docs).
 * Swiping between trip cards changes only search params, so it does not replay.
 */
export function RouteTransition() {
  const pathname = usePathname();
  const prev = useRef<string | null>(null);
  useEffect(() => {
    const from = prev.current;
    prev.current = pathname;
    const main = document.getElementById("app-main");
    // First load is covered by each screen's own entrance.
    if (!main || from === null || from === pathname) return;
    main.style.setProperty("--nav-dir", String(Math.sign(tabIndex(pathname) - tabIndex(from))));
    main.classList.remove("route-in");
    void main.offsetWidth; // restart the animation
    main.classList.add("route-in");
  }, [pathname]);
  return null;
}
