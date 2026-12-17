"use server";

import { redirect } from "next/navigation";
import { clearSession, setSession } from "@/lib/auth";
import { clearFailures, isBlocked, recordFailure } from "@/lib/rate-limit";
import { constantTimeEqual } from "@/lib/session";
import type { FormState } from "@/lib/types";

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const now = Date.now();
  if (isBlocked(now)) return { error: "Too many attempts. Wait a few minutes and try again." };

  const expected = process.env.APP_PASSWORD ?? "";
  const password = String(formData.get("password") ?? "");
  if (!expected || !constantTimeEqual(password, expected)) {
    recordFailure(now);
    return { error: "Wrong password." };
  }
  clearFailures();
  await setSession();
  redirect("/");
}

export async function logout(): Promise<void> {
  await clearSession();
  redirect("/login");
}
