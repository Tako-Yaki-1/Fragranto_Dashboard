"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { decantCostCents, formatPeso, pesosToCentavos } from "@/lib/calc";
import type { FormState } from "@/lib/types";
import { useToast } from "./toast";

type Props = {
  bottleId: number;
  volumeMl: number;
  costCents: number;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  /** Most recent decant sell price (centavos) per size, used to prefill the price. */
  sellBySize: Record<number, number>;
};

/** Pours one full bottle into a single decant size; over the bottle volume is refused. */
export function ConvertBottleButton({ bottleId, volumeMl, costCents, action, sellBySize }: Props) {
  const [state, formAction, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    try {
      return await action(prev, fd);
    } catch (error) {
      if ((error as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw error;
      return { error: "Couldn't reach the server. Reload the page and try again." };
    }
  }, {});
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const toast = useToast();

  const defaultSize = Math.min(10, Math.max(1, volumeMl));
  const defaultQty = Math.max(1, Math.floor(volumeMl / defaultSize));
  const [sizeMl, setSizeMl] = useState(String(defaultSize));
  const [qty, setQty] = useState(String(defaultQty));
  const [price, setPrice] = useState(
    sellBySize[defaultSize] !== undefined ? (sellBySize[defaultSize] / 100).toFixed(2) : "",
  );
  const [container, setContainer] = useState("");

  useEffect(() => {
    if (state.ok) {
      toast.show({ message: "Converted" });
      dialog.current?.close();
    }
  }, [state]);

  function pickSize(value: string) {
    setSizeMl(value);
    const size = Number(value);
    if (sellBySize[size] !== undefined) setPrice((sellBySize[size] / 100).toFixed(2));
  }

  const sizeNum = Number(sizeMl);
  const qtyNum = Number(qty);
  const valid = Number.isInteger(sizeNum) && sizeNum >= 1 && Number.isInteger(qtyNum) && qtyNum >= 1;
  const producedMl = valid ? sizeNum * qtyNum : 0;
  const over = valid && producedMl > volumeMl;
  const under = valid && producedMl <= volumeMl && producedMl < volumeMl;
  const containerCents = pesosToCentavos(container) ?? 0;
  // Decant unit cost = (whole bottle cost + empty containers for the pieces) / pieces.
  const perPiece = valid ? decantCostCents(costCents + containerCents * qtyNum, qtyNum) : 0;
  const totalConversion = valid ? costCents + containerCents * qtyNum : 0;

  return (
    <>
      <button
        type="button"
        className="btn btn-primary !min-h-11 !px-3 !text-xs"
        onClick={() => dialog.current?.showModal()}
      >
        Convert
      </button>

      <dialog ref={dialog} aria-labelledby={titleId} className="confirm-dialog">
        <h1 id={titleId} className="font-display text-2xl font-semibold">
          Convert full bottle
        </h1>
        <p className="mt-2 text-sm text-muted">
          Uses 1 bottle ({volumeMl} ml, cost {formatPeso(costCents)}). The whole bottle cost splits across
          the decants you pour.
        </p>

        <form action={formAction} className="mt-4">
          <input type="hidden" name="bottleId" value={bottleId} />
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              <span className="label">Size (ml)</span>
              <input
                name="sizeMl"
                inputMode="numeric"
                required
                min="1"
                max="1000"
                value={sizeMl}
                onChange={(event) => pickSize(event.target.value)}
                className="field"
              />
            </label>
            <label>
              <span className="label">Quantity</span>
              <input
                name="qty"
                inputMode="numeric"
                required
                min="1"
                max="10000"
                value={qty}
                onChange={(event) => setQty(event.target.value)}
                className="field"
              />
            </label>
            <label>
              <span className="label">Sell price ₱</span>
              <input
                name="sell"
                inputMode="decimal"
                required
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                placeholder="0.00"
                className="field"
              />
            </label>
            <label>
              <span className="label">Empty decant bottle ₱ (each)</span>
              <input
                name="containerCost"
                inputMode="decimal"
                value={container}
                onChange={(event) => setContainer(event.target.value)}
                placeholder="15"
                className="field"
              />
            </label>
          </div>

          <div className="mt-3 rounded-lg bg-bg p-3 text-xs text-muted" aria-live="polite">
            {valid && (
              <p>
                New batch: {qtyNum} × {sizeNum} ml · cost {formatPeso(perPiece)} each
                {containerCents > 0 && <> (incl. {formatPeso(containerCents)} container)</>}
              </p>
            )}
            {valid && totalConversion !== costCents && (
              <p>
                Total conversion cost: {formatPeso(costCents)} bottle + {formatPeso(containerCents * qtyNum)}{" "}
                containers = {formatPeso(totalConversion)}
              </p>
            )}
            {over && (
              <p role="alert" className="mt-1 font-medium text-accent">
                That pours {producedMl} ml — more than the {volumeMl} ml bottle.
              </p>
            )}
            {under && (
              <p className="mt-1 text-ink">
                Uses {producedMl} of {volumeMl} ml; the whole bottle cost still splits across the{" "}
                {qtyNum} piece{qtyNum === 1 ? "" : "s"}.
              </p>
            )}
            {valid && producedMl === volumeMl && <p className="mt-1">Uses all {volumeMl} ml.</p>}
          </div>

          {state.error && (
            <p role="alert" className="mt-3 rounded-lg bg-accent-soft p-3 text-sm text-accent">
              {state.error}
            </p>
          )}

          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              autoFocus
              disabled={pending}
              className="btn btn-outline"
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button type="submit" disabled={pending || over} className="btn btn-primary">
              {pending ? "Converting…" : "Convert bottle"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
