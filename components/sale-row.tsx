"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { deleteSaleAction, recreateSaleAction, updateSaleAction } from "@/app/actions/sales";
import { addedText, formatPeso, manilaToday, sizeText } from "@/lib/calc";
import type { SaleRow, SellableVariant } from "@/lib/types";
import { DeleteButton } from "./delete-button";
import { useToast } from "./toast";

// Table from lg (1024px) up; below that rows stack, and the actions column must fit both buttons.
export const ROW =
  "lg:grid lg:grid-cols-[7rem_1fr_3rem_7rem_7rem_8.5rem_8rem] lg:items-center lg:gap-3";
const dateFormat = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" });
const inputDateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" });

/** Rebuilding a deleted sale: its recorded amounts, cost and date, unchanged. */
function undoFields(sale: SaleRow): FormData {
  const fd = new FormData();
  fd.set("variantId", String(sale.variantId));
  fd.set("qty", String(sale.qty));
  fd.set("unitSell", (sale.unitSellCents / 100).toFixed(2));
  fd.set("unitCost", (sale.unitCostCents / 100).toFixed(2));
  fd.set("extraCost", (sale.extraCostCents / 100).toFixed(2));
  if (sale.buyerName) fd.set("buyer", sale.buyerName);
  fd.set("soldDate", inputDateFormat.format(new Date(sale.soldAt)));
  return fd;
}

export function SaleRowItem({
  sale,
  variants,
  highlight,
}: {
  sale: SaleRow;
  variants: SellableVariant[];
  highlight: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [picked, setPicked] = useState(sale.variantId);
  const [state, formAction, pending] = useActionState(updateSaleAction, {});
  const [submitting, startTransition] = useTransition();
  const toast = useToast();

  // A saved edit closes the panel, so reopening it shows the new values.
  useEffect(() => {
    if (state.ok) {
      setEditing(false);
      toast.show({ message: "Saved" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // Picking another batch brings its own price and cost; the original keeps what was recorded.
  const batch = variants.find((v) => v.variantId === picked);
  const keepsRecorded = picked === sale.variantId || !batch;
  const sellDefault = keepsRecorded ? sale.unitSellCents : batch.sellCents;
  const costDefault = keepsRecorded ? sale.unitCostCents : batch.costCents;

  // Submit through the action manually: the native `action` attribute resets all
  // fields after a refused save, losing the edits.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <li
      className={`sale-row flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line px-4 py-3 transition-opacity duration-200 last:border-0 ${ROW} ${
        highlight ? "sale-new" : ""
      }`}
    >
      <span className="text-sm font-medium">{dateFormat.format(new Date(sale.soldAt))}</span>

      <span className="text-sm">
        {sale.productName}
        <span className="text-muted"> · {sizeText(sale.kind, sale.sizeMl)}</span>
      </span>

      <span className="text-sm text-muted lg:text-right lg:text-ink">×{sale.qty}</span>

      <span className="text-sm font-semibold lg:text-right">{formatPeso(sale.revenueCents)}</span>

      <span
        className={`text-sm lg:text-right ${sale.profitCents < 0 ? "font-semibold text-accent" : "text-muted lg:text-ink"}`}
      >
        <span className="text-muted lg:hidden">profit after sale costs </span>
        {formatPeso(sale.profitCents)}
      </span>

      <span className="min-w-0 truncate text-sm text-muted">{sale.buyerName ?? "—"}</span>

      <div className="ml-auto flex items-center gap-2 lg:ml-0 lg:justify-self-end">
        <button
          type="button"
          onClick={() => setEditing((open) => !open)}
          aria-expanded={editing}
          className="btn btn-outline !min-h-11 !px-3 !text-xs"
        >
          {editing ? "Close" : "Edit"}
        </button>
        <DeleteButton
          id={sale.id}
          name={`${sale.productName} · ${sizeText(sale.kind, sale.sizeMl)}`}
          description="This removes the sale and returns its stock. You can undo for a few seconds."
          action={deleteSaleAction}
          onSuccess={() => {
            toast.show({
              id: "sale-deleted",
              message: "Sale deleted",
              undoLabel: "Undo",
              undo: () => {
                startTransition(async () => {
                  const undoState = await recreateSaleAction({}, undoFields(sale));
                  if (undoState.error) toast.show({ message: undoState.error });
                });
              },
            });
          }}
        />
      </div>

      {editing && (
        <form
          onSubmit={handleSubmit}
          className="mt-3 w-full basis-full rounded-xl border border-dashed border-line p-3 lg:col-span-full"
        >
          <input type="hidden" name="id" value={sale.id} />
          <div className="grid gap-2 sm:grid-cols-3">
            <label>
              <span className="label">Size sold</span>
              <select
                name="variantId"
                value={picked}
                onChange={(event) => setPicked(Number(event.target.value))}
                className="field"
              >
                {!variants.some((v) => v.variantId === sale.variantId) && (
                  <option value={sale.variantId}>{sizeText(sale.kind, sale.sizeMl)} — not for sale</option>
                )}
                {variants.map((v) => (
                  <option
                    key={v.variantId}
                    value={v.variantId}
                    disabled={v.stock === 0 && v.variantId !== sale.variantId}
                  >
                    {sizeText(v.kind, v.sizeMl)} · added {addedText(v.createdAt)} — {formatPeso(v.sellCents)} (
                    {v.stock} left)
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Date sold</span>
              <input
                type="date"
                name="soldDate"
                defaultValue={inputDateFormat.format(new Date(sale.soldAt))}
                max={manilaToday()}
                required
                className="field"
              />
            </label>
            <label>
              <span className="label">Quantity</span>
              <input
                name="qty"
                inputMode="numeric"
                min="1"
                max="100"
                required
                defaultValue={sale.qty}
                className="field"
              />
            </label>
            <label>
              <span className="label">Unit price ₱</span>
              <input
                key={picked}
                name="unitSell"
                inputMode="decimal"
                required
                defaultValue={(sellDefault / 100).toFixed(2)}
                className="field"
              />
            </label>
            <label>
              <span className="label">Cost per piece ₱</span>
              <input
                key={picked}
                name="unitCost"
                inputMode="decimal"
                required
                defaultValue={(costDefault / 100).toFixed(2)}
                className="field"
              />
            </label>
            <label>
              <span className="label">Shipping / packaging ₱ (optional)</span>
              <input
                name="extraCost"
                inputMode="decimal"
                defaultValue={(sale.extraCostCents / 100).toFixed(2)}
                className="field"
              />
            </label>
            <label>
              <span className="label">Buyer (optional)</span>
              <input name="buyer" maxLength={80} defaultValue={sale.buyerName ?? ""} className="field" />
            </label>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            {state.error ? (
              <p role="alert" className="text-sm text-accent">
                {state.error}
              </p>
            ) : (
              <p className="text-xs text-muted">
                Changing the size or quantity moves stock between sizes.
              </p>
            )}
            <button type="submit" disabled={pending || submitting} className="btn btn-primary !min-h-11">
              {pending || submitting ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      )}
    </li>
  );
}
