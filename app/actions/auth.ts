"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { clearSession, setSession } from "@/lib/auth";
import { clearFailures, isBlocked, recordFailure } from "@/lib/rate-limit";
import { constantTimeEqual } from "@/lib/session";
import type { FormState } from "@/lib/types";

async function clientKey(): Promise<string> {
  const headersList = await headers();
  const forwarded = headersList.get("x-forwarded-for");
  return headersList.get("x-real-ip") ?? (forwarded ? forwarded.split(",").at(-1)!.trim() : "local");
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const key = await clientKey();
  const now = Date.now();
  if (isBlocked(key, now)) return { error: "Too many attempts. Wait a few minutes and try again." };

  const expected = process.env.APP_PASSWORD ?? "";
  const password = String(formData.get("password") ?? "");
  if (!expected || !constantTimeEqual(password, expected)) {
    recordFailure(key, now);
    return { error: "Wrong password." };
  }
  clearFailures(key);
  await setSession();
  redirect("/");
}

export async function logout(): Promise<void> {
  await clearSession();
  redirect("/login");
}
