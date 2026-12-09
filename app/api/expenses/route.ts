import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { DEMO_MODE, DEMO_NOTICE } from "@/lib/demo";
import { saveExpenseInput } from "@/lib/save-expense";

const field = (body: Record<string, unknown>, key: string) => {
  const value = body[key];
  if (typeof value === "number") return String(value);
  return typeof value === "string" ? value.trim() : "";
};

/**
 * Receives an expense that was logged offline and queued on the phone.
 * The proxy answers 401 for a signed out visitor before this runs.
 * 201 saved, 422 refused for good, 503 try again later.
 */
export async function POST(request: NextRequest) {
  if (DEMO_MODE) return NextResponse.json({ error: DEMO_NOTICE }, { status: 422 });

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

  const result = await saveExpenseInput({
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
  revalidatePath("/", "layout");
  return NextResponse.json({ id: result.id }, { status: 201 });
}
