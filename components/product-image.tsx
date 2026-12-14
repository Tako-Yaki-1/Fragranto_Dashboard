"use client";

import { useRef, useState, useTransition } from "react";
import { deleteProductImageAction, setProductImageAction } from "@/app/actions/products";

const MAX_EDGE = 900;

async function toJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Encode failed"))), "image/jpeg", 0.82),
  );
}

export function ProductImage({
  productId,
  productName,
  hasImage,
  imageVersion,
}: {
  productId: number;
  productName: string;
  hasImage: boolean;
  imageVersion: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    let jpeg: Blob;
    try {
      jpeg = await toJpeg(file);
    } catch {
      setError("That file isn't a JPEG, PNG or WebP image.");
      return;
    }
    const data = new FormData();
    data.set("id", String(productId));
    data.set("file", jpeg, "photo.jpg");
    startTransition(async () => {
      const state = await setProductImageAction({}, data);
      if (state.error) setError(state.error);
    });
  }

  function remove() {
    const data = new FormData();
    data.set("id", String(productId));
    startTransition(async () => {
      await deleteProductImageAction(data);
    });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      {hasImage ? (
        <span className="group block overflow-hidden rounded-xl border border-line">
          <img
            src={`/products/${productId}/image?v=${encodeURIComponent(imageVersion ?? "")}`}
            width={88}
            height={88}
            alt={productName}
            className="h-[88px] w-[88px] object-cover transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-105"
          />
        </span>
      ) : (
        <div
          aria-hidden
          className="flex h-[88px] w-[88px] items-center justify-center rounded-xl border border-dashed border-line text-muted"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="size-7">
            <path d="M4 8h3l1.5-2h7L17 8h3v11H4Z" strokeLinejoin="round" />
            <circle cx="12" cy="13" r="3" />
          </svg>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void handleFile(file);
        }}
      />

      <div className="flex gap-1">
        <button
          type="button"
          className="btn btn-outline !min-h-7 !px-2 !text-[11px]"
          disabled={pending}
          onClick={() => inputRef.current?.click()}
        >
          {pending ? "Saving…" : hasImage ? "Change photo" : "Add photo"}
        </button>
        {hasImage && (
          <button
            type="button"
            className="btn btn-danger !min-h-7 !px-2 !text-[11px]"
            disabled={pending}
            onClick={remove}
          >
            Remove
          </button>
        )}
      </div>
      {error && <p className="max-w-[180px] text-[11px] text-accent">{error}</p>}
    </div>
  );
}
