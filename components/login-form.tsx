"use client";

import { useActionState } from "react";
import { login } from "@/app/actions";

/** With accounts it asks for an email too; a self-hosted install has only its one password. */
export function LoginForm({ accounts }: { accounts: boolean }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      {accounts && (
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Email
          <input
            className="field field-dark"
            type="email"
            name="email"
            defaultValue={state?.email}
            autoComplete="email"
            autoFocus
            required
          />
        </label>
      )}
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Password
        <input
          className="field field-dark"
          type="password"
          name="password"
          autoComplete="current-password"
          autoFocus={!accounts}
          required
        />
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
        {pending ? "Signing in" : "Sign in"}
      </button>
    </form>
  );
}
