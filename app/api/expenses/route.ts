import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, sessionUserId } from "@/lib/auth";
import { userTag } from "@/lib/queries";
import { routes } from "@/lib/routes";
import { saveExpenseInput } from "@/lib/save-expense";

const field = (body: Record<string, unknown>, key: string) => {
  const value = body[key];
  if (typeof value === "number") return String(value);
  return typeof value === "string" ? value.trim() : "";
};

/**
 * Receives an expense that was logged offline and queued on the phone.
 * 201 saved, 401 signed out, 422 refused for good, 503 try again later.
 */
export async function POST(request: NextRequest) {
  const userId = sessionUserId(request.cookies.get(SESSION_COOKIE)?.value);
  if (userId === null) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    const json: unknown = await request.json();
    if (!json || typeof json !== "object") throw new Error("Not an object");
    body = json as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const clientId = field(body, "clientId");
  if (!clientId) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const result = await saveExpenseInput(userId, {
    clientId,
    amount: field(body, "amount"),
    currency: field(body, "currency"),
    category: field(body, "category"),
    date: field(body, "date"),
    note: field(body, "note"),
    legId: field(body, "legId"),
    rate: field(body, "rate"),
    home: field(body, "home"),
    voucherId: field(body, "voucherId"),
    voucherAmount: field(body, "voucherAmount"),
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.retry ? 503 : 422 });
  }
  revalidateTag(userTag(userId), { expire: 0 });
  revalidatePath(routes.app, "layout");
  return NextResponse.json({ id: result.id }, { status: 201 });
}
