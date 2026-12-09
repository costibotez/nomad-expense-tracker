import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, sessionUserId } from "@/lib/auth";
import { routes } from "@/lib/routes";

/** Screens for people who are not signed in yet. */
const PUBLIC = new Set<string>([routes.login, routes.signup]);

/** Endpoints that check their own callers: the public price and Stripe's signed webhook. */
const OPEN_API = new Set<string>(["/api/offer", "/api/stripe/webhook"]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (OPEN_API.has(pathname)) return NextResponse.next();
  const signedIn = sessionUserId(request.cookies.get(SESSION_COOKIE)?.value) !== null;
  if (PUBLIC.has(pathname)) {
    return signedIn ? NextResponse.redirect(new URL(routes.app, request.url)) : NextResponse.next();
  }
  if (signedIn) return NextResponse.next();
  if (pathname === "/api" || pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  return NextResponse.redirect(new URL(routes.login, request.url));
}

export const config = { matcher: ["/app/:path*", "/api/:path*"] };
