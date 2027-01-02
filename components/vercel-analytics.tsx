"use client";

import { Analytics } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";
import { isPrivatePath } from "@/lib/private-path";

/** Cookieless visit counts for the public pages. Never inside the app or on share links. */
export function VercelAnalytics() {
  if (isPrivatePath(usePathname())) return null;
  return (
    <Analytics
      beforeSend={(event) =>
        isPrivatePath(window.location.pathname) ? null : { ...event, url: event.url.split(/[?#]/)[0] }
      }
    />
  );
}
