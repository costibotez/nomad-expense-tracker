import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isCurrencyCode } from "@/lib/places";
import { isIsoDate } from "@/lib/format";
import { SESSION_COOKIE, sessionUserId } from "@/lib/auth";
import { getHomeCurrency } from "@/lib/home-currency";
import { fetchRate } from "@/lib/rates";

export async function GET(request: NextRequest) {
  const currency = request.nextUrl.searchParams.get("currency") ?? "";
  const date = request.nextUrl.searchParams.get("date") ?? "";
  if (!isCurrencyCode(currency) || !isIsoDate(date)) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const userId = sessionUserId(request.cookies.get(SESSION_COOKIE)?.value);
  if (userId === null) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  return NextResponse.json({ rate: await fetchRate(currency, date, await getHomeCurrency(userId)) });
}
