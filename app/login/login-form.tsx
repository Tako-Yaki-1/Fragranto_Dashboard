"use client";

import { useActionState } from "react";
import { login } from "@/app/actions/auth";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="mt-8 space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.15em] text-muted">
          Password
        </span>
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          autoFocus
          required
          aria-invalid={state.error ? true : undefined}
          className="h-12 w-full rounded-lg border border-line bg-bg px-4 text-base text-ink transition-theme placeholder:text-muted/60"
          placeholder="Enter your password"
        />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-accent">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="h-12 w-full cursor-pointer rounded-lg bg-accent text-sm font-semibold tracking-wide text-white transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Checking…" : "Enter"}
      </button>
    </form>
  );
}
