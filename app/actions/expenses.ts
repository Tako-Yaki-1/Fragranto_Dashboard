"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { manilaDateToTimestamp, pesosToCentavos } from "@/lib/calc";
import { createExpense, deleteExpense, updateExpense } from "@/lib/queries";
import type { FormState } from "@/lib/types";
import { idFrom, text } from "@/lib/validate";

// Actions are public endpoints; the (app) layout does not guard them, so each checks the session.

export async function addExpenseAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const amountCents = pesosToCentavos(String(fd.get("amount") ?? ""));
  const note = text(fd.get("note"), 80);
  const spentAt = manilaDateToTimestamp(String(fd.get("spentDate") ?? ""));

  if (amountCents === null || amountCents === 0) return { error: "Enter an amount above zero." };
  if (note === undefined) return { error: "Description must be 80 characters or fewer." };
  if (!spentAt) return { error: "That date is in the future or invalid." };

  await createExpense({ amountCents, note, spentAt });
  revalidatePath("/expenses");
  revalidatePath("/");
  return { ok: true };
}

export async function updateExpenseAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const id = idFrom(fd.get("id"));
  const amountCents = pesosToCentavos(String(fd.get("amount") ?? ""));
  const note = text(fd.get("note"), 80);
  const spentAt = manilaDateToTimestamp(String(fd.get("spentDate") ?? ""));

  if (!id) return { error: "Invalid expense." };
  if (amountCents === null || amountCents === 0) return { error: "Enter an amount above zero." };
  if (note === undefined) return { error: "Description must be 80 characters or fewer." };
  if (!spentAt) return { error: "That date is in the future or invalid." };

  await updateExpense(id, { amountCents, note, spentAt });
  revalidatePath("/expenses");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteExpenseAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const id = idFrom(fd.get("id"));
  if (!id) return { error: "Invalid expense." };
  await deleteExpense(id);
  revalidatePath("/expenses");
  revalidatePath("/");
  return { ok: true };
}

/** Expense undo: re-records the deleted expense with its captured amount, note and date. */
export async function recreateExpenseAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const amountCents = pesosToCentavos(String(fd.get("amount") ?? ""));
  const note = text(fd.get("note"), 80);
  const spentAt = manilaDateToTimestamp(String(fd.get("spentDate") ?? ""));

  if (amountCents === null || amountCents === 0) return { error: "Enter an amount above zero." };
  if (note === undefined) return { error: "Description must be 80 characters or fewer." };
  if (!spentAt) return { error: "That date is in the future or invalid." };

  await createExpense({ amountCents, note, spentAt });
  revalidatePath("/expenses");
  revalidatePath("/");
  return { ok: true };
}
