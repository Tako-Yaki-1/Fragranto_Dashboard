"use server";

import { redirect } from "next/navigation";
import { clearSession, setSession } from "@/lib/auth";
import { constantTimeEqual } from "@/lib/session";
import type { FormState } from "@/lib/types";

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const expected = process.env.APP_PASSWORD ?? "";
  const password = String(formData.get("password") ?? "");
  if (!expected || !constantTimeEqual(password, expected)) {
    return { error: "Wrong password." };
  }
  await setSession();
  redirect("/");
}

export async function logout(): Promise<void> {
  await clearSession();
  redirect("/login");
}
