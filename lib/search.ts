/** Accent-free and lower-cased, so "Ambré" and "ambre" compare equal. */
function fold(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** The searchable words of a text: punctuation and spacing split them. */
function words(value: string): string[] {
  return fold(value)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/**
 * True when every word of the query starts a word of the text, so "amb" finds Ambre but "1"
 * does not find "Dec 13". Plain digits must match a whole word, so "1" is not "10".
 */
export function matches(text: string, query: string): boolean {
  const haystack = words(text);
  return words(query).every((word) =>
    haystack.some((candidate) => (/^\d+$/.test(word) ? candidate === word : candidate.startsWith(word))),
  );
}
