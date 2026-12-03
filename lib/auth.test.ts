import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hashPassword, verifyPassword } from "./password";

/** auth.ts reads ACCOUNTS when it loads, so each mode gets a fresh copy. */
async function load(env: Record<string, string>) {
  vi.resetModules();
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return import("./auth");
}

afterEach(() => vi.unstubAllEnvs());

describe("sessions on a self-hosted copy", () => {
  it("signs the owner in and refuses forged or other users' cookies", async () => {
    const auth = await load({ ACCOUNTS: "", APP_PASSWORD: "correct horse" });
    const token = auth.sessionToken(1)!;
    expect(auth.sessionUserId(token)).toBe(1);
    expect(auth.sessionUserId(token.slice(0, -1) + (token.endsWith("A") ? "B" : "A"))).toBeNull();
    expect(auth.sessionUserId(auth.sessionToken(2)!)).toBeNull();
    expect(auth.sessionUserId(undefined)).toBeNull();
  });

  it("keeps cookies from before accounts working", async () => {
    const auth = await load({ ACCOUNTS: "", APP_PASSWORD: "correct horse" });
    const legacy = createHmac("sha256", "correct horse").update("nomad-session-v1").digest("hex");
    expect(auth.sessionUserId(legacy)).toBe(1);
  });

  it("signs everyone out when the password changes", async () => {
    const before = (await load({ ACCOUNTS: "", APP_PASSWORD: "old password" })).sessionToken(1)!;
    const after = await load({ ACCOUNTS: "", APP_PASSWORD: "new password" });
    expect(after.sessionUserId(before)).toBeNull();
  });
});

describe("sessions with accounts", () => {
  const secret = "x".repeat(40);

  it("ties each cookie to one account", async () => {
    const auth = await load({ ACCOUNTS: "1", SESSION_SECRET: secret, APP_PASSWORD: "" });
    expect(auth.sessionUserId(auth.sessionToken(42)!)).toBe(42);
    const [, signature] = auth.sessionToken(42)!.split(".");
    expect(auth.sessionUserId(`43.${signature}`)).toBeNull();
  });

  it("refuses to sign anything without a long enough secret", async () => {
    const auth = await load({ ACCOUNTS: "1", SESSION_SECRET: "short", APP_PASSWORD: "" });
    expect(auth.sessionToken(1)).toBeNull();
    expect(auth.sessionUserId("1.abc")).toBeNull();
  });

  it("does not accept a password-era cookie", async () => {
    const auth = await load({ ACCOUNTS: "1", SESSION_SECRET: secret, APP_PASSWORD: "correct horse" });
    const legacy = createHmac("sha256", "correct horse").update("nomad-session-v1").digest("hex");
    expect(auth.sessionUserId(legacy)).toBeNull();
  });
});

describe("passwords", () => {
  it("verifies the right password only", async () => {
    const hash = await hashPassword("a long enough password");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("a long enough password", hash)).toBe(true);
    expect(await verifyPassword("a long enough passworD", hash)).toBe(false);
    expect(await verifyPassword("anything", null)).toBe(false);
  });
});
