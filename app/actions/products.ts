"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { pesosToCentavos } from "@/lib/calc";
import { idFrom, text, wholeNumber } from "@/lib/validate";
import {
  addBottle,
  addVariant,
  adjustStock,
  archiveProduct,
  archiveVariant,
  convertBottle,
  createProduct,
  deleteProduct,
  deleteProductImage,
  deleteProductWithSales,
  deleteVariant,
  deleteVariantWithSales,
  setProductImage,
  updateProduct,
  updateVariant,
} from "@/lib/queries";
import type { FormState } from "@/lib/types";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 1024 * 1024;

// Actions are public endpoints; the (app) layout does not guard them, so each checks the session.


function refresh() {
  revalidatePath("/products");
  revalidatePath("/available");
  revalidatePath("/");
  revalidatePath("/sold");
}

export async function createProductAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const name = text(fd.get("name"), 80);
  const brand = text(fd.get("brand"), 200);
  const notes = text(fd.get("notes"), 200);
  if (!name) return { error: "Enter a perfume name (1–80 characters)." };
  if (brand === undefined) return { error: "Brand must be 200 characters or fewer." };
  if (notes === undefined) return { error: "Notes must be 200 characters or fewer." };

  const photo = fd.get("photo");
  const hasPhoto = photo instanceof File && photo.size > 0;
  if (hasPhoto) {
    if (!IMAGE_TYPES.has(photo.type)) return { error: "That file isn't a JPEG, PNG or WebP image." };
    if (photo.size > MAX_IMAGE_BYTES) return { error: "Photo must be under 1 MB." };
  }

  const id = await createProduct({ name, brand, notes });
  let photoFailed = false;
  if (hasPhoto) {
    try {
      await setProductImage(id, photo.type, Buffer.from(await photo.arrayBuffer()));
    } catch {
      photoFailed = true;
    }
  }
  refresh();
  if (photoFailed) {
    return { ok: true, error: "Perfume added, but its photo was not saved — add it from the card." };
  }
  return { ok: true };
}

export async function updateProductAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const id = idFrom(fd.get("id"));
  const name = text(fd.get("name"), 80);
  const brand = text(fd.get("brand"), 200);
  const notes = text(fd.get("notes"), 200);
  if (!id) return { error: "Invalid product." };
  if (!name) return { error: "Enter a perfume name (1–80 characters)." };
  if (brand === undefined) return { error: "Brand must be 200 characters or fewer." };
  if (notes === undefined) return { error: "Notes must be 200 characters or fewer." };

  await updateProduct(id, { name, brand, notes });
  refresh();
  return { ok: true };
}

export async function addVariantAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const productId = idFrom(fd.get("productId"));
  const sizeMl = wholeNumber(fd.get("sizeMl"), 1, 1000);
  const sellCents = pesosToCentavos(String(fd.get("sell") ?? ""));
  const costCents = pesosToCentavos(String(fd.get("cost") ?? ""));
  const stock = wholeNumber(fd.get("stock"), 0, 100000);

  if (!productId) return { error: "Invalid product." };
  if (!sizeMl) return { error: "Size must be whole millilitres, 1–1000." };
  if (sellCents === null) return { error: "Enter a valid selling price." };
  if (costCents === null) return { error: "Enter a valid cost." };
  if (stock === null) return { error: "Stock must be 0–100000." };

  await addVariant({ productId, sizeMl, sellCents, costCents, stock });
  refresh();
  return { ok: true };
}

export async function addBottleAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const productId = idFrom(fd.get("productId"));
  const sellCents = pesosToCentavos(String(fd.get("sell") ?? ""));
  const costCents = pesosToCentavos(String(fd.get("cost") ?? ""));
  const stock = wholeNumber(fd.get("stock"), 0, 100000);
  const volumeMl = wholeNumber(fd.get("volumeMl"), 1, 10000);

  if (!productId) return { error: "Invalid product." };
  if (sellCents === null) return { error: "Enter a valid selling price." };
  if (costCents === null) return { error: "Enter a valid cost." };
  if (stock === null) return { error: "Stock must be 0–100000." };
  if (volumeMl === null) return { error: "Bottle volume must be whole millilitres, 1–10000." };

  await addBottle({ productId, sellCents, costCents, stock, volumeMl });
  refresh();
  return { ok: true };
}

export async function updateVariantAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const id = idFrom(fd.get("id"));
  const sellCents = pesosToCentavos(String(fd.get("sell") ?? ""));
  const costCents = pesosToCentavos(String(fd.get("cost") ?? ""));
  const volumeRaw = String(fd.get("volumeMl") ?? "").trim();
  const volumeMl = volumeRaw === "" ? undefined : wholeNumber(volumeRaw, 1, 10000);

  if (!id) return { error: "Invalid size." };
  if (sellCents === null) return { error: "Enter a valid selling price." };
  if (costCents === null) return { error: "Enter a valid cost." };
  if (volumeMl === null) return { error: "Bottle volume must be whole millilitres, 1–10000." };

  await updateVariant(id, { sellCents, costCents, volumeMl });
  refresh();
  return { ok: true };
}

export async function convertBottleAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const bottleId = idFrom(fd.get("bottleId"));
  const sizeMl = wholeNumber(fd.get("sizeMl"), 1, 1000);
  const qty = wholeNumber(fd.get("qty"), 1, 10000);
  const sellCents = pesosToCentavos(String(fd.get("sell") ?? ""));

  if (!bottleId) return { error: "Invalid bottle batch." };
  if (sizeMl === null) return { error: "Size must be whole millilitres, 1–1000." };
  if (qty === null) return { error: "Quantity must be 1–10000." };
  if (sellCents === null) return { error: "Enter a valid selling price." };

  const containerRaw = String(fd.get("containerCost") ?? "").trim();
  const containerCostCents = containerRaw === "" ? 0 : pesosToCentavos(containerRaw);
  if (containerCostCents === null) return { error: "Enter a valid empty decant bottle cost." };

  const result = await convertBottle({ bottleId, sizeMl, qty, sellCents, containerCostCents });
  if (!result.ok) return { error: result.error };
  refresh();
  return { ok: true };
}

export async function deleteProductAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const id = idFrom(fd.get("id"));
  if (!id) return { error: "Invalid product." };

  // The delete dialog's checkbox sends force=true: delete the perfume together with its sales.
  if (String(fd.get("force")) === "true") {
    await deleteProductWithSales(id);
    refresh();
    revalidatePath("/sales");
    return { ok: true };
  }

  const result = await deleteProduct(id);
  if (!result.ok) {
    return {
      error: `This perfume has ${result.sales} sale${result.sales === 1 ? "" : "s"}. Archive it instead, or tick the box to delete it together with its sales.`,
    };
  }
  refresh();
  return { ok: true };
}

export async function adjustStockAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const id = idFrom(fd.get("id"));
  const qty = wholeNumber(fd.get("qty"), 1, 10000);
  const op = String(fd.get("op") ?? "");
  const costRaw = String(fd.get("cost") ?? "").trim();
  const sellRaw = String(fd.get("sell") ?? "").trim();
  if (!id) return { error: "Invalid size." };
  if (!qty) return { error: "Quantity must be 1–10000." };
  if (op !== "in" && op !== "out") return { error: "Choose add or remove." };

  const costCents = costRaw === "" ? undefined : pesosToCentavos(costRaw);
  const sellCents = sellRaw === "" ? undefined : pesosToCentavos(sellRaw);
  if (costCents === null) return { error: "Enter a valid cost for this stock." };
  if (sellCents === null) return { error: "Enter a valid selling price." };

  const prices = op === "in" ? { costCents, sellCents } : {};
  const result = await adjustStock(id, op === "out" ? -qty : qty, prices);
  if (!result.ok) return { error: result.error };
  refresh();
  return { ok: true };
}

export async function archiveProductAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const id = idFrom(fd.get("id"));
  if (!id) return { error: "Invalid product." };
  await archiveProduct(id, String(fd.get("archived")) === "true");
  refresh();
  return { ok: true };
}

export async function archiveVariantAction(fd: FormData): Promise<void> {
  await requireAuth();
  const id = idFrom(fd.get("id"));
  if (!id) return;
  await archiveVariant(id, String(fd.get("archived")) === "true");
  refresh();
}

export async function deleteVariantAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const id = idFrom(fd.get("id"));
  if (!id) return { error: "Invalid size." };

  // The delete dialog's checkbox sends force=true: delete the size together with its sales.
  if (String(fd.get("force")) === "true") {
    await deleteVariantWithSales(id);
    refresh();
    revalidatePath("/sales");
    return { ok: true };
  }

  const result = await deleteVariant(id);
  if (!result.ok) {
    return {
      error: `This size has ${result.sales} sale${result.sales === 1 ? "" : "s"}. Archive it instead, or tick the box to delete it together with its sales.`,
    };
  }
  refresh();
  return { ok: true };
}

export async function setProductImageAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAuth();
  const id = idFrom(fd.get("id"));
  const file = fd.get("file");
  if (!id) return { error: "Invalid product." };
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image file." };
  if (!IMAGE_TYPES.has(file.type)) return { error: "That file isn't a JPEG, PNG or WebP image." };
  if (file.size > MAX_IMAGE_BYTES) return { error: "Photo must be under 1 MB." };

  await setProductImage(id, file.type, Buffer.from(await file.arrayBuffer()));
  refresh();
  return { ok: true };
}

export async function deleteProductImageAction(fd: FormData): Promise<void> {
  await requireAuth();
  const id = idFrom(fd.get("id"));
  if (!id) return;
  await deleteProductImage(id);
  refresh();
}
