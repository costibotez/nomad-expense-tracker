import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "nomad_session";

/**
 * Two ways to run the tracker:
 * - Self-hosted (the default): one person, one APP_PASSWORD, signed in as user 1.
 * - Accounts (ACCOUNTS=1): the hosted service, where every buyer has their own
 *   email, password and data. Needs SESSION_SECRET.
 */
export const ACCOUNTS = process.env.ACCOUNTS === "1";

/** The self-hosted owner. Everything a self-hosted install holds belongs to this user. */
export const OWNER_ID = 1;

function safeEqual(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/**
 * The key that signs session cookies. On a self-hosted install it includes the
 * password, so changing APP_PASSWORD still logs every device out.
 */
function signingKey() {
  const secret = process.env.SESSION_SECRET ?? "";
  if (ACCOUNTS) return secret.length >= 32 ? secret : null;
  const password = process.env.APP_PASSWORD;
  return password ? `${secret}|${password}` : null;
}

function sign(key: string, userId: number) {
  return createHmac("sha256", key).update(`nomad-session-v2:${userId}`).digest("base64url");
}

/** The cookie value for a signed-in user, or null when signing in is not configured. */
export function sessionToken(userId: number) {
  const key = signingKey();
  return key ? `${userId}.${sign(key, userId)}` : null;
}

/** Cookies from before accounts existed: derived from the password alone. */
function legacyToken() {
  const password = process.env.APP_PASSWORD;
  return password ? createHmac("sha256", password).update("nomad-session-v1").digest("hex") : null;
}

/** The user a session cookie belongs to, or null if it is missing, forged or out of date. */
export function sessionUserId(value: string | undefined): number | null {
  if (!value) return null;
  const key = signingKey();
  if (!key) return null;
  const match = /^(\d{1,10})\.([A-Za-z0-9_-]{43})$/.exec(value);
  if (match) {
    const userId = Number(match[1]);
    if (!ACCOUNTS && userId !== OWNER_ID) return null;
    return safeEqual(match[2], sign(key, userId)) ? userId : null;
  }
  // A self-hosted install keeps devices signed in across the upgrade.
  const legacy = ACCOUNTS ? null : legacyToken();
  return legacy && safeEqual(value, legacy) ? OWNER_ID : null;
}

export function isCorrectPassword(input: string) {
  const password = process.env.APP_PASSWORD;
  return Boolean(password && safeEqual(input, password));
}
