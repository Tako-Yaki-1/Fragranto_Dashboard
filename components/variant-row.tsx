"use client";

import { useActionState, startTransition, useTransition } from "react";
import { formatPeso, sizeText } from "@/lib/calc";
import type { FormState, Variant } from "@/lib/types";
import {
  adjustStockAction,
  archiveVariantAction,
  convertBottleAction,
  deleteVariantAction,
  updateVariantAction,
} from "@/app/actions/products";
import { ConvertBottleButton } from "./convert-bottle-button";
import { DeleteButton } from "./delete-button";
import { useToast } from "./toast";

const addedFormat = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" });

export function VariantRow({
  variant,
  sellBySize = {},
  productArchived = false,
}: {
  variant: Variant;
  /** Latest active decant price per size, for prefilling a bottle conversion. */
  sellBySize?: Record<number, number>;
  productArchived?: boolean;
}) {
  const [stockState, stockAction, stockPending] = useActionState(adjustStockAction, {});
  const [editState, editAction, editPending] = useActionState(updateVariantAction, {});
  const toast = useToast();
  const [undoing, startUndo] = useTransition();
  const [archiveState, archiveAction, archivePending] = useActionState(
    async (_prev: FormState, fd: FormData): Promise<FormState> => {
      await archiveVariantAction(fd);
      if (String(fd.get("archived")) === "true") {
        toast.show({
          id: "archive-variant",
          message: "Archived",
          undoLabel: "Undo",
          undo: () => {
            const restore = new FormData();
            restore.set("id", String(variant.id));
            restore.set("archived", "false");
            startUndo(async () => {
              await archiveVariantAction(restore);
            });
          },
        });
      }
      return { ok: true };
    },
    {},
  );
  const isBottle = variant.kind === "bottle";
  const canConvert = isBottle && !variant.archived && !productArchived && variant.stock >= 1;

  return (
    <li className={`rounded-xl border border-line p-3 ${variant.archived ? "opacity-55" : ""}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-display text-lg font-semibold">
          {isBottle ? `Full bottle · ${variant.volumeMl} ml` : `${variant.sizeMl} ml`}
        </span>
        <span className="text-sm">
          {formatPeso(variant.sellCents)}
          <span className="text-muted"> · cost {formatPeso(variant.costCents)}</span>
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
            variant.stock === 0 ? "bg-accent-soft text-accent" : "bg-bg text-muted"
          }`}
        >
          {variant.stock === 0 ? "Out of stock" : `${variant.stock} in stock`}
        </span>
        {variant.archived && <span className="text-xs font-medium text-muted">Archived</span>}
        <span className="basis-full text-xs text-muted">
          added {addedFormat.format(new Date(variant.createdAt))}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {canConvert && (
          <ConvertBottleButton
            bottleId={variant.id}
            volumeMl={variant.volumeMl}
            costCents={variant.costCents}
            action={convertBottleAction}
            sellBySize={sellBySize}
          />
        )}
        <details className="min-w-0">
          <summary className="btn btn-outline !min-h-11 w-fit cursor-pointer list-none !px-3 !text-xs [&::-webkit-details-marker]:hidden">
            Manage
          </summary>
          <div className="mt-2 space-y-3 rounded-xl border border-dashed border-line p-3">
            {/* A batch's price is changed with Edit; a new price means a new batch. */}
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
              <button type="submit" name="op" value="in" disabled={stockPending} className="btn btn-outline">
                + Add
              </button>
              <button type="submit" name="op" value="out" disabled={stockPending} className="btn btn-outline">
                − Remove
              </button>
            </form>
            {stockState.error && (
              <p role="alert" className="text-sm text-accent">
                {stockState.error}
              </p>
            )}

            <form
              key={`${variant.sellCents}-${variant.costCents}-${variant.volumeMl}`}
              action={editAction}
              className="flex flex-wrap items-end gap-2 border-t border-line pt-3"
            >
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
              {isBottle && (
                <label>
                  <span className="label">Volume (ml)</span>
                  <input
                    name="volumeMl"
                    inputMode="numeric"
                    required
                    min="1"
                    max="10000"
                    defaultValue={variant.volumeMl}
                    className="field !w-24"
                  />
                </label>
              )}
              <button type="submit" disabled={editPending} className="btn btn-primary !min-h-11">
                {editPending ? "Saving…" : "Save"}
              </button>
            </form>
            {editState.error && (
              <p role="alert" className="text-sm text-accent">
                {editState.error}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <form action={archiveAction}>
                <input type="hidden" name="id" value={variant.id} />
                <input type="hidden" name="archived" value={variant.archived ? "false" : "true"} />
                <button
                  type="submit"
                  disabled={archivePending || undoing}
                  className={`btn !min-h-11 !px-3 !text-xs ${variant.archived ? "btn-outline" : "btn-danger"}`}
                >
                  {archivePending ? "Saving…" : variant.archived ? "Restore" : "Archive"}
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
        </details>
      </div>
    </li>
  );
}
