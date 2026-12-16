"use client";

import { useActionState } from "react";
import { formatPeso, sizeText } from "@/lib/calc";
import type { FormState, Variant } from "@/lib/types";
import {
  adjustStockAction,
  archiveVariantAction,
  deleteVariantAction,
  updateVariantAction,
} from "@/app/actions/products";
import { DeleteButton } from "./delete-button";

const addedFormat = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" });

export function VariantRow({ variant }: { variant: Variant }) {
  const [stockState, stockAction, stockPending] = useActionState(adjustStockAction, {});
  const [editState, editAction, editPending] = useActionState(updateVariantAction, {});

  return (
    <li className={`rounded-xl border border-line p-3 ${variant.archived ? "opacity-55" : ""}`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="min-w-16 font-display text-lg font-semibold">
          {variant.kind === "bottle" ? "Full bottle" : `${variant.sizeMl} ml`}
        </span>
        <span className="text-sm">
          {formatPeso(variant.sellCents)}
          <span className="text-muted"> · cost {formatPeso(variant.costCents)}</span>
        </span>
        <span className="text-xs text-muted">
          added {addedFormat.format(new Date(variant.createdAt))}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
            variant.stock === 0 ? "bg-accent-soft text-accent" : "bg-bg text-muted"
          }`}
        >
          {variant.stock === 0 ? "Out of stock" : `${variant.stock} in stock`}
        </span>
        {variant.archived && <span className="text-xs font-medium text-muted">Archived</span>}
        <div className="ml-auto flex items-center gap-2">
          <form action={archiveVariantAction}>
            <input type="hidden" name="id" value={variant.id} />
            <input type="hidden" name="archived" value={variant.archived ? "false" : "true"} />
            <button type="submit" className="btn btn-danger !min-h-9 !px-3 !text-xs">
              {variant.archived ? "Restore" : "Archive"}
            </button>
          </form>
          <DeleteButton
            id={variant.id}
            name={sizeText(variant.kind, variant.sizeMl)}
            description={
              variant.kind === "bottle"
                ? "This removes this bottle batch. It cannot be undone."
                : `This removes this batch of ${variant.sizeMl} ml. It cannot be undone.`
            }
            forceLabel="Also delete all sales of this batch. This changes my revenue and profit history."
            action={deleteVariantAction}
          />
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <form action={stockAction} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="id" value={variant.id} />
          <label className="w-16">
            <span className="label">Qty</span>
            <input
              name="qty"
              inputMode="numeric"
              defaultValue="1"
              min="1"
              className="field"
              aria-label={`Quantity to adjust for ${sizeText(variant.kind, variant.sizeMl)}`}
            />
          </label>
          <label className="w-24">
            <span className="label">New cost ₱</span>
            <input name="cost" inputMode="decimal" placeholder="unchanged" className="field" />
          </label>
          <label className="w-24">
            <span className="label">New sell ₱</span>
            <input name="sell" inputMode="decimal" placeholder="unchanged" className="field" />
          </label>
          <button type="submit" name="op" value="in" disabled={stockPending} className="btn btn-outline">
            + Add
          </button>
          <button type="submit" name="op" value="out" disabled={stockPending} className="btn btn-outline">
            − Remove
          </button>
        </form>

        <details className="rounded-lg">
          <summary className="btn btn-outline !min-h-9 w-fit !px-3 !text-xs">Edit</summary>
          <form action={editAction} className="mt-2 flex flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={variant.id} />
            <label>
              <span className="label">Sell ₱</span>
              <input
                name="sell"
                inputMode="decimal"
                defaultValue={(variant.sellCents / 100).toFixed(2)}
                className="field !w-28"
              />
            </label>
            <label>
              <span className="label">Cost ₱</span>
              <input
                name="cost"
                inputMode="decimal"
                defaultValue={(variant.costCents / 100).toFixed(2)}
                className="field !w-28"
              />
            </label>
            <button type="submit" disabled={editPending} className="btn btn-primary !min-h-11">
              {editPending ? "Saving…" : "Save"}
            </button>
          </form>
          {editState.error && (
            <p role="alert" className="mt-2 text-sm text-accent">
              {editState.error}
            </p>
          )}
        </details>
      </div>

      {stockState.error && (
        <p role="alert" className="mt-2 text-sm text-accent">
          {stockState.error}
        </p>
      )}
    </li>
  );
}
