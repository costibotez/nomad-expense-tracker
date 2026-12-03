"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createAccount } from "@/app/actions";

const KEY = "nomad-checkout";

/**
 * Keeps the Stripe checkout id on this device until it has opened an account,
 * so closing the tab after paying does not lose the purchase. Coming back to
 * the signup screen without one picks the saved one up again.
 */
export function RememberCheckout({ id, state }: { id: string | null; state: "paid" | "used" | "invalid" | "none" }) {
  const router = useRouter();
  useEffect(() => {
    try {
      if (state === "paid" && id) localStorage.setItem(KEY, id);
      else if (state === "used" || state === "invalid") localStorage.removeItem(KEY);
      else if (state === "none") {
        const saved = localStorage.getItem(KEY);
        if (saved) router.replace(`?checkout=${encodeURIComponent(saved)}`);
      }
    } catch {
      // Private browsing without storage: the link in the address bar still works.
    }
  }, [id, state, router]);
  return null;
}

/** Email and password for a new account, opened by a paid checkout or an invite code. */
export function SignupForm({ checkout, email, withCode }: { checkout?: string; email?: string; withCode?: boolean }) {
  const [state, action, pending] = useActionState(createAccount, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      {checkout && <input type="hidden" name="checkout" value={checkout} />}
      {withCode && (
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Invite code
          <input className="field field-dark" name="code" autoComplete="off" required />
        </label>
      )}
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Email
        <input
          className="field field-dark"
          type="email"
          name="email"
          defaultValue={state?.email ?? email}
          autoComplete="email"
          required
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Choose a password
        <input
          className="field field-dark"
          type="password"
          name="password"
          autoComplete="new-password"
          minLength={10}
          autoFocus={Boolean(email)}
          required
        />
        <span className="text-xs font-normal text-hero-muted">At least 10 characters.</span>
      </label>
      {state?.error && (
        <p role="alert" className="text-sm text-[#ff8a89]">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="press-deep min-h-14 rounded-full bg-brand font-semibold text-brand-ink disabled:opacity-60"
      >
        {pending ? "Creating your account" : "Create account"}
      </button>
    </form>
  );
}
