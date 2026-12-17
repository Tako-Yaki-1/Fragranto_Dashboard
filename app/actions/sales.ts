"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { manilaDateToTimestamp, pesosToCentavos } from "@/lib/calc";
import { createSale, deleteSale, updateSale } from "@/lib/queries";
import type { FormState } from "@/lib/types";
import { idFrom, wholeNumber } from "@/lib/validate";

// Actions are public endpoints; the (app) layout does not guard them, so each checks the session.

export async function recordSale(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const variantId = idFrom(fd.get("variantId"));
  const qty = wholeNumber(fd.get("qty"), 1, 100);
  const unitSellCents = pesosToCentavos(String(fd.get("unitSell") ?? ""));
  const extraRaw = String(fd.get("extraCost") ?? "").trim();
  const extraCostCents = extraRaw === "" ? 0 : pesosToCentavos(extraRaw);
  const buyer = String(fd.get("buyer") ?? "").trim();
  const soldAt = manilaDateToTimestamp(String(fd.get("soldDate") ?? ""));

  if (!variantId) return { error: "Choose a perfume and size." };
  if (!qty) return { error: "Quantity must be 1–100." };
  if (unitSellCents === null) return { error: "Enter a valid selling price." };
  if (extraCostCents === null) return { error: "Enter a valid shipping or packaging cost." };
  if (buyer.length > 80) return { error: "Buyer name must be 80 characters or fewer." };
  if (!soldAt) return { error: "That date is in the future or invalid." };

  const result = await createSale({
    variantId,
    qty,
    unitSellCents,
    extraCostCents,
    buyerName: buyer === "" ? null : buyer,
    soldAt,
  });
  if (!result.ok) return { error: result.error };

  revalidatePath("/sales");
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/available");
  revalidatePath("/sold");
  return { ok: true, saleId: result.id };
}

export async function updateSaleAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const id = idFrom(fd.get("id"));
  const variantId = idFrom(fd.get("variantId"));
  const qty = wholeNumber(fd.get("qty"), 1, 100);
  const unitSellCents = pesosToCentavos(String(fd.get("unitSell") ?? ""));
  const unitCostCents = pesosToCentavos(String(fd.get("unitCost") ?? ""));
  const extraRaw = String(fd.get("extraCost") ?? "").trim();
  const extraCostCents = extraRaw === "" ? 0 : pesosToCentavos(extraRaw);
  const buyer = String(fd.get("buyer") ?? "").trim();
  const soldAt = manilaDateToTimestamp(String(fd.get("soldDate") ?? ""));

  if (!id) return { error: "Invalid sale." };
  if (!variantId) return { error: "Choose a size." };
  if (!qty) return { error: "Quantity must be 1–100." };
  if (unitSellCents === null) return { error: "Enter a valid selling price." };
  if (unitCostCents === null) return { error: "Enter a valid cost." };
  if (extraCostCents === null) return { error: "Enter a valid shipping or packaging cost." };
  if (buyer.length > 80) return { error: "Buyer name must be 80 characters or fewer." };
  if (!soldAt) return { error: "That date is in the future or invalid." };

  const result = await updateSale(id, {
    variantId,
    qty,
    unitSellCents,
    unitCostCents,
    extraCostCents,
    buyerName: buyer === "" ? null : buyer,
    soldAt,
  });
  if (!result.ok) return { error: result.error };

  revalidatePath("/sales");
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/available");
  revalidatePath("/sold");
  return { ok: true };
}

export async function deleteSaleAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const id = idFrom(fd.get("id"));
  if (!id) return { error: "Invalid sale." };
  await deleteSale(id);
  revalidatePath("/sales");
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/available");
  revalidatePath("/sold");
  return { ok: true };
}

/** Sale undo: re-records the deleted sale with its captured amounts, cost included. */
export async function recreateSaleAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const variantId = idFrom(fd.get("variantId"));
  const qty = wholeNumber(fd.get("qty"), 1, 100);
  const unitSellCents = pesosToCentavos(String(fd.get("unitSell") ?? ""));
  const unitCostCents = pesosToCentavos(String(fd.get("unitCost") ?? ""));
  const extraRaw = String(fd.get("extraCost") ?? "").trim();
  const extraCostCents = extraRaw === "" ? 0 : pesosToCentavos(extraRaw);
  const buyer = String(fd.get("buyer") ?? "").trim();
  const soldAt = manilaDateToTimestamp(String(fd.get("soldDate") ?? ""));

  if (!variantId) return { error: "Invalid sale." };
  if (!qty) return { error: "Quantity must be 1–100." };
  if (unitSellCents === null) return { error: "Enter a valid selling price." };
  if (unitCostCents === null) return { error: "Enter a valid cost." };
  if (extraCostCents === null) return { error: "Enter a valid shipping or packaging cost." };
  if (buyer.length > 80) return { error: "Buyer name must be 80 characters or fewer." };
  if (!soldAt) return { error: "That date is in the future or invalid." };

  const result = await createSale({
    variantId,
    qty,
    unitSellCents,
    unitCostCents,
    extraCostCents,
    buyerName: buyer === "" ? null : buyer,
    soldAt,
  });
  if (!result.ok) return { error: `Couldn't undo — ${result.error.toLowerCase()}` };
  revalidatePath("/sales");
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/available");
  revalidatePath("/sold");
  return { ok: true };
}
