import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, sessionToken, sessionUserId } from "./auth";
import { routes } from "./routes";

/** The signed-in user, or a trip to the login screen. Every page and action that touches data starts here. */
export async function requireUser() {
  const store = await cookies();
  const userId = sessionUserId(store.get(SESSION_COOKIE)?.value);
  if (userId === null) redirect(routes.login);
  return userId;
}

export async function startSession(userId: number) {
  const token = sessionToken(userId);
  if (!token) throw new Error("Signing in is not configured.");
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}
