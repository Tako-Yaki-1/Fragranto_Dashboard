"use client";

import { createContext, Fragment, useContext, useState, type ReactNode } from "react";
import { matches } from "@/lib/search";

type Search = { query: string; setQuery: (query: string) => void };

const SearchContext = createContext<Search | null>(null);

export function useSearch(): Search {
  const value = useContext(SearchContext);
  if (!value) throw new Error("SearchBox, FilteredItems and NoMatches must sit inside <SearchScope>.");
  return value;
}

/** Holds one page's query; the box and the list read it from here. */
export function SearchScope({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState("");
  return <SearchContext.Provider value={{ query, setQuery }}>{children}</SearchContext.Provider>;
}

export function SearchBox({ label, placeholder }: { label: string; placeholder: string }) {
  const { query, setQuery } = useSearch();
  return (
    <div className="relative">
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        // Escape clears; the search field is not a dialog, so nothing else is expected.
        onKeyDown={(event) => {
          if (event.key === "Escape") setQuery("");
        }}
        aria-label={label}
        placeholder={placeholder}
        // Our clear button is the only one: hide the browser's own (Chrome/Safari).
        className="field pr-11 pl-9 [&::-webkit-search-cancel-button]:appearance-none"
      />
      {query !== "" && (
        <button
          type="button"
          onClick={() => setQuery("")}
          aria-label="Clear search"
          className="fade-in absolute top-1/2 right-0 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:text-ink"
        >
          <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="size-4">
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  );
}

export type SearchItem = { id: number | string; text: string; node: ReactNode };

/** Renders the items whose text matches the query; `empty` shows instead when none do. */
export function FilteredItems({ items, empty }: { items: SearchItem[]; empty?: ReactNode }) {
  const { query } = useSearch();
  const shown = items.filter((item) => matches(item.text, query));
  if (shown.length === 0) return <>{empty}</>;
  return (
    <>
      {shown.map((item) => (
        <Fragment key={item.id}>{item.node}</Fragment>
      ))}
    </>
  );
}

/** The "nothing matches" message, naming the query. The caller supplies the surrounding element. */
export function NoMatches() {
  const { query, setQuery } = useSearch();
  return (
    <span role="status" className="inline-flex flex-wrap items-center justify-center gap-x-2">
      Nothing matches “{query}”.
      <button type="button" onClick={() => setQuery("")} className="underline">
        Clear search
      </button>
    </span>
  );
}
