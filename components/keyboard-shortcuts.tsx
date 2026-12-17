"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Desktop shortcuts: `/` focuses the page's search, `N` opens /sold. No visual hint. */
export function KeyboardShortcuts() {
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // Inside an open confirm dialog the keys belong to the dialog, not the page.
      if (document.querySelector("dialog[open]")) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      const typing =
        target instanceof HTMLElement &&
        (target.isContentEditable || !!target.closest("input, textarea, select, [contenteditable]"));
      if (typing) return;
      if (!window.matchMedia("(min-width: 1024px)").matches) return;
      if (event.key === "/") {
        event.preventDefault(); // Firefox quick-find
        document.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
      } else if (event.key.toLowerCase() === "n") {
        router.push("/sold");
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return null;
}
