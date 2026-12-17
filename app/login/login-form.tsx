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
          className="field !h-12 !px-4"
          placeholder="Enter your password"
        />
      </label>
      {state.error && (
        <p role="alert" className="fade-in text-sm text-accent">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary !h-12 w-full !text-sm"
      >
        {pending ? "Checking…" : "Log in"}
      </button>
    </form>
  );
}
