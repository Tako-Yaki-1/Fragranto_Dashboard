/** Trimmed text or null when empty; undefined when it exceeds max. */
export function text(fd: FormDataEntryValue | null, max: number): string | null | undefined {
  const value = String(fd ?? "").trim();
  if (value === "") return null;
  return value.length <= max ? value : undefined;
}

/** Digits-only integer within [min, max], else null. */
export function wholeNumber(fd: FormDataEntryValue | null, min: number, max: number): number | null {
  const value = String(fd ?? "").trim();
  if (!/^\d+$/.test(value)) return null;
  const n = Number(value);
  return n >= min && n <= max ? n : null;
}

/** Largest value a Postgres `serial` id can hold. */
const MAX_ID = 2_147_483_647;

export function idFrom(fd: FormDataEntryValue | null): number | null {
  return wholeNumber(fd, 1, MAX_ID);
}
