"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { deleteSaleAction, recordSale } from "@/app/actions/sales";
import { addedText, formatPeso, pesosToCentavos, sizeText } from "@/lib/calc";
import { pickPrefill } from "@/lib/sold";
import type { SellableVariant } from "@/lib/types";
import { useToast } from "./toast";

/** Eases the displayed amount toward its target; instant when motion is reduced. */
function useAnimatedCents(target: number): number {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  const frame = useRef(0);

  useEffect(() => {
    const from = current.current;
    if (from === target) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = target;
      setShown(target);
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 220);
      const value = Math.round(from + (target - from) * (1 - (1 - t) ** 3));
      current.current = value;
      setShown(value);
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [target]);

  return shown;
}

function AnimatedMoney({ cents, className }: { cents: number; className: string }) {
  return <span className={className}>{formatPeso(useAnimatedCents(cents))}</span>;
}

export function SoldForm({
  variants,
  today,
  initialVariantId = null,
}: {
  variants: SellableVariant[];
  today: string;
  initialVariantId?: number | null;
}) {
  const [state, formAction, pending] = useActionState(recordSale, {});
  const [submitting, startTransition] = useTransition();
  const toast = useToast();
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState("");
  const [extra, setExtra] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);

  const products = useMemo(() => {
    const map = new Map<number, { id: number; name: string; brand: string | null }>();
    for (const v of variants) map.set(v.productId, { id: v.productId, name: v.productName, brand: v.brand });
    return [...map.values()];
  }, [variants]);

  const sizes = variants.filter((v) => String(v.productId) === productId);
  const selected = variants.find((v) => String(v.variantId) === variantId);

  useEffect(() => {
    if (state.error) errorRef.current?.focus();
  }, [state.error]);

  // A "Sell this" tap lands here preselected: one perfume, one batch, its price.
  useEffect(() => {
    const prefill = pickPrefill(variants, initialVariantId);
    if (!prefill) return;
    setProductId(String(prefill.productId));
    setVariantId(String(prefill.variantId));
    setPrice(prefill.price);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A recorded sale keeps the form open: selection, buyer and date stay, ready for the next one.
  useEffect(() => {
    if (!state.ok || !state.saleId) return;
    const saleId = state.saleId;
    setQty("1");
    toast.show({
      id: "sale-recorded",
      message: "Sale recorded",
      undoLabel: "Undo",
      undo: () => {
        const fd = new FormData();
        fd.set("id", String(saleId));
        startTransition(async () => {
          const undoState = await deleteSaleAction({}, fd);
          if (undoState.error) toast.show({ message: "Couldn't undo" });
        });
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const unitCents = pesosToCentavos(price) ?? 0;
  const quantity = Number(qty) || 0;
  const revenueCents = unitCents * quantity;
  const profitCents = selected
    ? quantity * (unitCents - selected.costCents) - (pesosToCentavos(extra) ?? 0)
    : 0;

  function pickProduct(value: string) {
    setProductId(value);
    setVariantId("");
    setPrice("");
  }

  function pickVariant(value: string) {
    setVariantId(value);
    const variant = variants.find((v) => String(v.variantId) === value);
    setPrice(variant ? (variant.sellCents / 100).toFixed(2) : "");
  }

  // Submit through the action manually: the native `action` attribute resets all
  // fields after a failed sale, losing the chosen size and date.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className="label">Perfume</span>
          <select
            className="field"
            value={productId}
            onChange={(e) => pickProduct(e.target.value)}
            required
          >
            <option value="">Choose a perfume…</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.brand ? ` — ${p.brand}` : ""}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span className="label">Size</span>
          <select
            name="variantId"
            className="field"
            value={variantId}
            onChange={(e) => pickVariant(e.target.value)}
            required
            disabled={!productId}
          >
            <option value="">{productId ? "Choose a size…" : "Pick a perfume first"}</option>
            {sizes.map((v) => (
              <option key={v.variantId} value={v.variantId} disabled={v.stock === 0}>
                {sizeText(v.kind, v.sizeMl)} · added {addedText(v.createdAt)} — {formatPeso(v.sellCents)} (
                {v.stock} left)
              </option>
            ))}
          </select>
          {selected && (
            <span className={`mt-1 block text-xs ${selected.stock <= 2 ? "text-accent" : "text-muted"}`}>
              {selected.stock} in stock
            </span>
          )}
          {selected?.hasImage && (
            <img
              key={selected.variantId}
              src={`/products/${selected.productId}/image?v=${encodeURIComponent(selected.imageVersion ?? "")}`}
              width={40}
              height={40}
              alt={`${selected.productName} photo`}
              className="fade-in mt-2 h-10 w-10 rounded-lg border border-line object-cover"
            />
          )}
        </label>

        <label>
          <span className="label">Unit price ₱</span>
          <input
            name="unitSell"
            inputMode="decimal"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="field"
            placeholder="0.00"
          />
        </label>

        <label>
          <span className="label">Quantity</span>
          <input
            name="qty"
            inputMode="numeric"
            required
            min="1"
            max="100"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            className="field"
          />
        </label>

        <label>
          <span className="label">Shipping / packaging ₱ (optional)</span>
          <input
            name="extraCost"
            inputMode="decimal"
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
            className="field"
            placeholder="0.00"
          />
        </label>

        <label>
          <span className="label">Date sold</span>
          <input type="date" name="soldDate" defaultValue={today} max={today} required className="field" />
        </label>

        <label className="sm:col-span-2">
          <span className="label">Buyer (optional)</span>
          <input name="buyer" maxLength={80} className="field" placeholder="Name or handle" />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
        <p className="text-sm text-muted">
          Line total <AnimatedMoney cents={revenueCents} className="text-base font-semibold text-ink" />
          {selected && (
            <span className="ml-3">
              Profit ≈{" "}
              <AnimatedMoney
                cents={profitCents}
                className={profitCents < 0 ? "font-semibold text-accent" : "font-semibold text-ink"}
              />
            </span>
          )}
        </p>
        <button
          type="submit"
          disabled={pending || submitting || !selected}
          aria-busy={pending || submitting}
          className="btn btn-primary !h-12 !px-8 !text-base"
        >
          {pending || submitting ? "Recording…" : "Sold"}
        </button>
      </div>

      {state.error && (
        <p ref={errorRef} tabIndex={-1} role="alert" className="fade-in text-sm text-accent">
          {state.error}
        </p>
      )}

      <p className="text-xs text-muted">
        Wrong entry? Delete it from <Link href="/sales" className="underline">Sales</Link> and the stock comes back.
      </p>
    </form>
  );
}
