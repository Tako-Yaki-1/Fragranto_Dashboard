"use client";

import { startTransition, useEffect, useRef, useState, useActionState } from "react";
import { toJpeg } from "@/lib/image";
import type { FormState } from "@/lib/types";
import { useToast } from "./toast";

type Props = {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  initial?: { id: number; name: string; brand: string | null; notes: string | null };
  submitLabel: string;
};

export function ProductForm({ action, initial, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const toast = useToast();
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const typedName = useRef("");
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function clearPhoto() {
    setPhoto(null);
    setPhotoUrl((url) => {
      if (url) URL.revokeObjectURL(url);
      return null;
    });
  }

  // Each finished action returns a fresh state object, so a second create still clears.
  // React already resets uncontrolled inputs after a form action; the typed name is kept
  // in a ref because it is gone from the DOM by the time this effect runs.
  useEffect(() => {
    if (!state.ok) return;
    if (initial) toast.show({ message: "Saved" });
    clearPhoto();
    if (initial) return;
    formRef.current?.reset();
    setAdded(typedName.current);
  }, [state, initial]);

  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoError(null);
    let jpeg: Blob;
    try {
      jpeg = await toJpeg(file);
    } catch {
      setPhotoError("That file isn't a JPEG, PNG or WebP image.");
      return;
    }
    clearPhoto();
    setPhoto(new File([jpeg], "photo.jpg", { type: "image/jpeg" }));
    setPhotoUrl(URL.createObjectURL(jpeg));
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    setAdded(null);
    typedName.current = String(new FormData(event.currentTarget).get("name") ?? "");
    if (!photo) return;
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    data.set("photo", photo);
    startTransition(() => formAction(data));
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <label>
        <span className="label">Perfume</span>
        <input
          name="name"
          required
          maxLength={80}
          defaultValue={initial?.name}
          placeholder="e.g. Noir Oud"
          className="field"
        />
      </label>
      <label>
        <span className="label">Brand (optional)</span>
        <input name="brand" maxLength={200} defaultValue={initial?.brand ?? ""} className="field" />
      </label>
      <label className="sm:col-span-2">
        <span className="label">Notes (optional)</span>
        <input
          name="notes"
          maxLength={200}
          defaultValue={initial?.notes ?? ""}
          placeholder="smoky, amber, vanilla"
          className="field"
        />
      </label>
      {!initial && (
        <div className="sm:col-span-2">
          <span className="label">Photo (optional)</span>
          <div className="flex items-center gap-3">
            {photoUrl ? (
              <img
                src={photoUrl}
                width={64}
                height={64}
                alt="Chosen perfume photo"
                className="h-16 w-16 rounded-lg border border-line object-cover"
              />
            ) : (
              <div
                aria-hidden
                className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-line text-muted"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="size-5">
                  <path d="M4 8h3l1.5-2h7L17 8h3v11H4Z" strokeLinejoin="round" />
                  <circle cx="12" cy="13" r="3" />
                </svg>
              </div>
            )}
            <button
              type="button"
              className="btn btn-outline !min-h-11 !px-3 !text-xs"
              onClick={() => inputRef.current?.click()}
            >
              {photo ? "Change photo" : "Choose photo"}
            </button>
            {photo && (
              <button
                type="button"
                className="text-xs text-muted underline hover:text-accent"
                onClick={clearPhoto}
              >
                Remove
              </button>
            )}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void pickPhoto(file);
            }}
          />
          {photoError && (
            <p role="alert" className="mt-2 text-xs text-accent">
              {photoError}
            </p>
          )}
        </div>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-accent sm:col-span-2">
          {state.error}
        </p>
      )}
      {added && (
        <p role="status" className="text-sm text-muted sm:col-span-2">
          Added <span className="font-medium text-ink">{added}</span>. Add a bottle or decant on its card to sell it.
        </p>
      )}
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} aria-busy={pending} className="btn btn-primary">
          {pending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
